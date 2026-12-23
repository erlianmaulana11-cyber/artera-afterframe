import { describe, expect, it } from 'vitest';
import { handleTmdb } from '../api/tmdb';
import { addSeries, logEpisodes, setRating, type CatalogSeries } from '../src/features/library/actions';
import type { Library } from '../src/features/library/types';
import { matchEpisode, moveSeasonRecords, syncSeries } from '../src/features/series/sync';
import { createDatabase, fakeClient, signIn } from './local-supabase';
import { loadCloud, saveCloud } from '../src/features/library/cloud';

const env = { VITE_SUPABASE_URL: 'https://sb.test', VITE_SUPABASE_PUBLISHABLE_KEY: 'pk', TMDB_READ_ACCESS_TOKEN: 'rahasia-tmdb', OWNER_USER_ID: 'owner' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

/** Tiruan Supabase auth dan TMDB. */
function fake(userId: string | null, seasons = 2, failSeason?: number) {
  const calls: string[] = [];
  const fetcher = (async (input: string) => {
    const url = new URL(input);
    calls.push(url.href);
    if (url.host === 'sb.test') return userId ? json({ id: userId }) : json({}, 401);
    if (url.pathname === '/3/search/movie') return json({ results: [{ id: 5, title: 'Film', release_date: '2020-01-02', poster_path: '/a.jpg' }] });
    const summary = Array.from({ length: seasons }, (_, i) => ({ id: 900 + i, season_number: i, name: `S${i}` }));
    const append = url.searchParams.get('append_to_response');
    const extra = Object.fromEntries((append?.split(',') ?? []).filter((k) => k !== `season/${failSeason}`).map((k) => {
      const n = Number(k.split('/')[1]);
      return [k, { episodes: [{ id: 7000 + n, episode_number: 1, name: `Ep ${n}`, air_date: '', runtime: null }] }];
    }));
    return json({ id: 9, name: 'Serial', first_air_date: '2020-01-01', genres: [{ name: 'Drama' }], seasons: summary, ...extra });
  }) as typeof fetch;
  return { fetcher, calls };
}
const call = (query: string, user: string | null, extra = env, auth: string | null = 'Bearer x', seasons = 2, fail?: number) => {
  const f = fake(user, seasons, fail);
  return handleTmdb(new URL(`http://x/api/tmdb?${query}`), auth, extra, f.fetcher).then((r) => ({ ...r, calls: f.calls }));
};

describe('/api/tmdb', () => {
  it('hanya melayani pemilik', async () => {
    expect((await call('kind=movie&q=a', 'owner', env, null)).status).toBe(401);
    expect((await call('kind=movie&q=a', null)).status).toBe(401);
    const other = await call('kind=movie&q=a', 'orang-lain');
    expect(other.status).toBe(403);
    expect(other.calls.some((c) => c.includes('themoviedb'))).toBe(false);
    expect((await call('kind=movie&q=a', 'owner', { ...env, OWNER_USER_ID: '' })).status).toBe(403);
  });
  it('menolak jenis dan ID yang tidak valid, dan tidak membocorkan token', async () => {
    expect((await call('kind=person&q=a', 'owner')).status).toBe(400);
    expect((await call('kind=movie&id=../account', 'owner')).status).toBe(400);
    const ok = await call('kind=movie&q=a', 'owner');
    expect(ok.body).toEqual([{ tmdbId: 5, title: 'Film', originalTitle: 'Film', synopsis: '', posterPath: '/a.jpg', date: '2020-01-02' }]);
    expect(JSON.stringify(ok.body)).not.toContain('rahasia-tmdb');
  });
  it('mengambil semua season, 20 per permintaan, dan gagal utuh jika satu hilang', async () => {
    const all = await call('kind=series&id=9', 'owner', env, 'Bearer x', 45);
    expect((all.body as CatalogSeries).seasons).toHaveLength(45);
    expect(all.calls.filter((c) => c.includes('append_to_response'))).toHaveLength(3);
    expect((await call('kind=series&id=9', 'owner', env, 'Bearer x', 45, 30)).status).toBe(502);
  });
});

const now = '2026-12-01T00:00:00.000Z';
const later = '2026-12-03T00:00:00.000Z';
const ep = (tmdbId: number, episodeNumber: number, title: string) => ({ tmdbId, episodeNumber, title, airDate: '2020-01-01', runtime: 40 });
const show = (seasons: CatalogSeries['seasons'], fetchedAt = now): CatalogSeries => ({
  tmdbId: 9, title: 'Serial', originalTitle: 'Serial', synopsis: '', firstAirDate: '2020-01-01', genres: ['Drama'], posterPath: '/p.jpg', fetchedAt, seasons,
});
const s1 = (episodes: ReturnType<typeof ep>[], tmdbId = 900) => ({ tmdbId, seasonNumber: 1, name: 'Season 1', episodes });
const empty: Library = {
  profile: { displayName: 'A', accentColor: '#a78bfa', timezone: 'Asia/Jakarta' },
  movies: [], series: [], seasons: [], episodes: [], watchHistory: [], ratings: [], reviews: [], watchlist: [], favorites: [],
};
const scores = { story: 4, acting: 4, visual: 4, sound: 4, enjoyment: 4 };

function watchedSeries(titles = ['Awal', 'Akhir']) {
  let lib = addSeries(empty, show([s1([ep(1, 1, titles[0]), ep(2, 2, titles[1])])]), 'watching', now);
  lib = logEpisodes(lib, lib.episodes.map((e) => e.id), '2026-11-01', '2026-12-01', now);
  return setRating(lib, { seasonId: lib.seasons[0].id }, scores);
}
const byTmdb = (lib: Library, id: number) => lib.episodes.find((e) => e.tmdbId === id)!;

describe('sinkronisasi', () => {
  it('menambah episode baru, menandai yang hilang, dan mencabut tandanya', () => {
    const before = watchedSeries();
    const id = before.series[0].id;
    const gone = syncSeries(before, id, show([s1([ep(1, 1, 'Awal'), ep(3, 3, 'Baru')])], later));
    expect(gone.episodes).toHaveLength(3);
    expect(byTmdb(gone, 2).removedAt).toBe(later);
    expect(gone.watchHistory).toEqual(before.watchHistory);
    const back = syncSeries(gone, id, show([s1([ep(1, 1, 'Awal'), ep(2, 2, 'Akhir')])], later));
    expect(byTmdb(back, 2).removedAt).toBeNull();
  });
  it('menolak data lama', () => {
    const lib = watchedSeries();
    expect(() => syncSeries(lib, lib.series[0].id, show([], '2020-01-01T00:00:00.000Z'))).toThrow(/lebih lama/);
  });
  it('ID episode dan season berganti: riwayat dan rating ikut pindah', () => {
    const before = watchedSeries();
    const after = syncSeries(before, before.series[0].id, show([s1([ep(11, 1, 'Awal'), ep(12, 2, 'Akhir')], 901)], later));
    expect(new Set(after.watchHistory.map((w) => w.episodeId))).toEqual(new Set([byTmdb(after, 11).id, byTmdb(after, 12).id]));
    expect(after.ratings[0].seasonId).toBe(after.seasons.find((s) => s.tmdbId === 901)!.id);
  });
  it('judul generik tidak dicocokkan otomatis; bisa dicocokkan manual', () => {
    const before = watchedSeries(['Episode 1', 'Episode 2']);
    let after = syncSeries(before, before.series[0].id, show([s1([ep(11, 1, 'Episode 1'), ep(12, 2, 'Episode 2')], 901)], later));
    expect(after.watchHistory).toEqual(before.watchHistory);
    expect(after.ratings).toEqual(before.ratings);
    after = matchEpisode(after, byTmdb(after, 1).id, byTmdb(after, 11).id);
    expect(after.watchHistory.some((w) => w.episodeId === byTmdb(after, 11).id)).toBe(true);
    const [oldSeason, newSeason] = [900, 901].map((t) => after.seasons.find((s) => s.tmdbId === t)!.id);
    after = moveSeasonRecords(after, oldSeason, newSeason);
    expect(after.ratings[0].seasonId).toBe(newSeason);
  });
  it('hasil sinkronisasi diterima database dan terbaca sama', async () => {
    const db = await createDatabase();
    await signIn(db, '00000000-0000-4000-8000-00000000000a');
    const client = fakeClient(db);
    const start = await loadCloud(client);
    const before = { ...watchedSeries(), profile: start.profile };
    await saveCloud(client, start, before, false);
    const after = syncSeries(before, before.series[0].id, show([s1([ep(11, 1, 'Awal'), ep(12, 2, 'Akhir')], 901)], later));
    await saveCloud(client, before, after, false);
    const loaded = await loadCloud(client);
    const sorted = <T extends { id: string }>(rows: T[]) => [...rows].sort((a, b) => a.id.localeCompare(b.id));
    expect(sorted(loaded.watchHistory)).toEqual(sorted(after.watchHistory));
    expect(sorted(loaded.ratings)).toEqual(sorted(after.ratings));
    expect(loaded.series[0].posterPath).toBe('/p.jpg');
    expect(loaded.series[0].lastSyncedAt).toBe(later);
    expect(loaded.episodes).toHaveLength(4);
  });
});
