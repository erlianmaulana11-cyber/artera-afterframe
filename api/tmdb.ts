// Perantara ke TMDB. Token TMDB hanya ada di server, dan hanya akun pemilik yang dilayani.
// Di Vercel file ini menjadi alamat /api/tmdb; saat `npm run dev` dipanggil dari vite.config.ts.
import type { CatalogMovie, CatalogSeries } from '../src/features/library/actions';

declare const process: { env: Record<string, string | undefined> };

export type Env = Record<string, string | undefined>;

export interface SearchResult {
  tmdbId: number;
  title: string;
  originalTitle: string;
  date: string;
  synopsis: string;
  posterPath: string | null;
}

class Fail extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function requireOwner(authorization: string | null, env: Env, fetcher: typeof fetch) {
  if (!authorization?.startsWith('Bearer ')) throw new Fail(401, 'Harus login.');
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_PUBLISHABLE_KEY) throw new Fail(500, 'Supabase belum diisi di server.');
  const res = await fetcher(`${env.VITE_SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY, authorization },
  });
  if (!res.ok) throw new Fail(401, 'Sesi tidak berlaku. Silakan login ulang.');
  const user = (await res.json()) as { id?: string };
  // Tanpa OWNER_USER_ID semua permintaan ditolak.
  if (!env.OWNER_USER_ID || user.id !== env.OWNER_USER_ID) {
    throw new Fail(403, 'Akun ini bukan pemilik arsip. Periksa OWNER_USER_ID.');
  }
}

function tmdbClient(env: Env, fetcher: typeof fetch) {
  return async (path: string, params: Record<string, string> = {}): Promise<any> => {
    if (!env.TMDB_READ_ACCESS_TOKEN) throw new Fail(500, 'TMDB_READ_ACCESS_TOKEN belum diisi.');
    const query = new URLSearchParams({ language: 'en-US', ...params });
    const res = await fetcher(`https://api.themoviedb.org/3${path}?${query}`, {
      headers: { accept: 'application/json', authorization: `Bearer ${env.TMDB_READ_ACCESS_TOKEN}` },
    });
    if (res.status === 404) throw new Fail(404, 'Judul tidak ditemukan di TMDB.');
    if (res.status === 401) throw new Fail(502, 'TMDB menolak token. Periksa TMDB_READ_ACCESS_TOKEN.');
    if (res.status === 429) throw new Fail(502, 'TMDB sedang membatasi permintaan. Coba sebentar lagi.');
    if (!res.ok) throw new Fail(502, `TMDB bermasalah (${res.status}).`);
    return res.json();
  };
}

const genres = (list: { name: string }[] | undefined) => (list ?? []).map((g) => g.name);

const base = (d: any) => ({
  tmdbId: d.id as number,
  title: (d.title ?? d.name ?? d.original_title ?? d.original_name ?? 'Tanpa judul') as string,
  originalTitle: (d.original_title ?? d.original_name ?? d.title ?? d.name ?? '') as string,
  synopsis: (d.overview ?? '') as string,
  posterPath: (d.poster_path ?? null) as string | null,
});

async function movie(tmdb: ReturnType<typeof tmdbClient>, id: number): Promise<CatalogMovie> {
  const d = await tmdb(`/movie/${id}`);
  return { ...base(d), backdropPath: d.backdrop_path ?? null, releaseDate: d.release_date ?? '', genres: genres(d.genres), runtime: d.runtime ?? 0 };
}

/** Detail series beserta semua season. Jika satu permintaan gagal, seluruhnya gagal. */
async function series(tmdb: ReturnType<typeof tmdbClient>, id: number): Promise<CatalogSeries> {
  const d = await tmdb(`/tv/${id}`);
  const numbers: number[] = (d.seasons ?? []).map((s: any) => s.season_number);
  const details: any[] = [];
  for (let i = 0; i < numbers.length; i += 20) { // TMDB membatasi 20 tambahan per permintaan
    const chunk = numbers.slice(i, i + 20);
    const part = await tmdb(`/tv/${id}`, { append_to_response: chunk.map((n) => `season/${n}`).join(',') });
    for (const n of chunk) {
      if (!part[`season/${n}`]?.episodes) throw new Fail(502, `Season ${n} tidak terkirim lengkap oleh TMDB.`);
      details.push({ summary: d.seasons.find((s: any) => s.season_number === n), ...part[`season/${n}`] });
    }
  }
  return {
    ...base(d),
    backdropPath: d.backdrop_path ?? null,
    firstAirDate: d.first_air_date ?? '',
    genres: genres(d.genres),
    seasons: details.map((s) => ({
      tmdbId: s.summary.id,
      seasonNumber: s.summary.season_number,
      name: s.summary.season_number === 0 ? 'Spesial' : s.summary.name || `Season ${s.summary.season_number}`,
      episodes: s.episodes.map((e: any) => ({
        tmdbId: e.id,
        episodeNumber: e.episode_number,
        title: e.name || `Episode ${e.episode_number}`,
        airDate: e.air_date || null,
        runtime: e.runtime ?? 0,
      })),
    })),
  };
}

export async function handleTmdb(url: URL, authorization: string | null, env: Env, fetcher: typeof fetch = fetch) {
  try {
    await requireOwner(authorization, env, fetcher);
    const tmdb = tmdbClient(env, fetcher);
    const kind = url.searchParams.get('kind');
    if (kind !== 'movie' && kind !== 'series') throw new Fail(400, 'Jenis tidak dikenal.');

    const term = url.searchParams.get('q')?.trim();
    if (term) {
      const d = await tmdb(kind === 'movie' ? '/search/movie' : '/search/tv', { query: term.slice(0, 100), include_adult: 'false' });
      const results: SearchResult[] = d.results.map((r: any) => ({ ...base(r), date: r.release_date ?? r.first_air_date ?? '' }));
      return { status: 200, body: results };
    }

    const id = Number(url.searchParams.get('id'));
    if (!Number.isInteger(id) || id <= 0) throw new Fail(400, 'ID tidak valid.');
    const body = kind === 'movie' ? await movie(tmdb, id) : { ...(await series(tmdb, id)), fetchedAt: new Date().toISOString() };
    return { status: 200, body };
  } catch (error) {
    if (error instanceof Fail) return { status: error.status, body: { message: error.message } };
    return { status: 502, body: { message: 'Tidak bisa menghubungi TMDB. Coba lagi.' } };
  }
}

export async function GET(request: Request): Promise<Response> {
  const { status, body } = await handleTmdb(new URL(request.url), request.headers.get('authorization'), process.env);
  return Response.json(body, { status, headers: { 'cache-control': 'private, no-store' } });
}
