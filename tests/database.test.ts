import { beforeAll, describe, expect, it } from 'vitest';
import * as act from '../src/features/library/actions';
import { MOVIES, SERIES } from '../src/features/library/catalog';
import { loadCloud, saveCloud } from '../src/features/library/cloud';
import { createSeed } from '../src/features/library/seed';
import type { Library } from '../src/features/library/types';
import { createDatabase, fakeClient, signIn } from './local-supabase';

const today = '2026-12-22';
const now = `${today}T00:00:00.000Z`;
const OWNER = '11111111-1111-1111-1111-111111111111';
const OTHER = '22222222-2222-2222-2222-222222222222';

let db: Awaited<ReturnType<typeof createDatabase>>;
let client: ReturnType<typeof fakeClient>;
let lib: Library;

/** Urutan baris dan updatedAt (diisi database) tidak dibandingkan. */
function comparable(l: Library) {
  const out: Record<string, unknown> = { profile: l.profile };
  for (const [key, rows] of Object.entries(l)) {
    if (key === 'profile') continue;
    out[key] = (rows as any[])
      // Entri Watchlist series dibuat database dan aplikasi; hanya targetnya yang harus sama.
      .map(({ updatedAt: _u, ...row }) => row)
      .sort((a, b) => a.id.localeCompare(b.id));
  }
  return out;
}

/** Jalankan aksi, simpan, muat ulang, dan pastikan database sama dengan layar. */
async function step(action: (l: Library) => Library, replace = false) {
  const next = action(lib);
  await saveCloud(client, lib, next, replace);
  const stored = await loadCloud(client);
  expect(comparable(stored)).toEqual(comparable(next));
  lib = stored;
}

const movie = (tmdbId: number) => lib.movies.find((m) => m.tmdbId === tmdbId)!.id;
const series = (tmdbId: number) => lib.series.find((s) => s.tmdbId === tmdbId)!.id;
const episode = (tmdbId: number, season: number, number: number) => {
  const s = lib.seasons.find((x) => x.seriesId === series(tmdbId) && x.seasonNumber === season)!;
  return lib.episodes.find((e) => e.seasonId === s.id && e.episodeNumber === number)!.id;
};
const history = (episodeOrMovie: string) =>
  lib.watchHistory.filter((w) => w.movieId === episodeOrMovie || w.episodeId === episodeOrMovie).map((w) => w.id);

beforeAll(async () => {
  db = await createDatabase();
  await signIn(db, OWNER);
  client = fakeClient(db);
  lib = await loadCloud(client);
}, 60_000);

describe('database', () => {
  it('membuat profil otomatis dan mulai kosong', () => {
    expect(lib.profile.timezone).toBe('Asia/Jakarta');
    expect(lib.movies).toHaveLength(0);
  });

  it('menyimpan seluruh data contoh sekaligus', async () => {
    await step(() => createSeed(today), true);
    expect(lib.movies.length).toBeGreaterThan(10);
  });

  it('mengikuti aksi aplikasi', async () => {
    await step((l) => act.logMovie(l, movie(108), today)); // keluar Watchlist
    await step((l) => act.setRating(l, { movieId: movie(108) }, { story: 4, acting: 0, visual: null, sound: null, enjoyment: null }));
    await step((l) => act.setReview(l, { movieId: movie(108) }, { thoughts: 'uji', liked: '', disliked: '', moments: '' }));
    await step((l) => act.toggleFavorite(l, { kind: 'movie', id: movie(108) }, now));
    await step((l) => act.removeHistory(l, history(movie(108)), now, 'watchlist'));
    await step((l) => act.removeFromWatchlist(l, { kind: 'movie', id: movie(108) }, now)); // film terhapus
    await step((l) => act.addMovie(l, MOVIES.find((m) => m.tmdbId === 108)!, null, now));
    await step((l) => act.logEpisodes(l, [episode(205, 1, 1)], today, today, now)); // plan to watch -> watching
    await step((l) => act.removeHistory(l, history(episode(205, 1, 1)), now, 'watchlist'));
    await step((l) => act.setStatus(l, series(205), 'watching', now));
    await step((l) => act.setStatus(l, series(205), 'plan_to_watch', now));
    await step((l) => act.removeFromWatchlist(l, { kind: 'series', id: series(205) }, now));
    await step((l) => act.addSeries(l, SERIES.find((s) => s.tmdbId === 205)!, 'plan_to_watch', now));
    await step((l) => act.removeHistory(l, history(movie(101)), now, 'delete'));
    await step((l) => act.deleteTitle(l, { kind: 'series', id: series(201) }));
    await step((l) => act.setProfile(l, { ...l.profile, displayName: 'Uji', accentColor: '#8fb8d8' }));
  });

  it('membatalkan seluruh paket jika satu baris melanggar aturan', async () => {
    const before = comparable(lib);
    const watched = movie(103);
    const bad: Library = {
      ...lib,
      profile: { ...lib.profile, displayName: 'tidak boleh tersimpan' },
      watchlist: [...lib.watchlist, { id: act.newId(), movieId: watched, seriesId: null, addedAt: now }],
    };
    await expect(saveCloud(client, lib, bad, false)).rejects.toThrow('tidak bisa masuk Watchlist');
    const orphan: Library = { ...lib, watchHistory: lib.watchHistory.filter((w) => w.movieId !== watched) };
    await expect(saveCloud(client, lib, orphan, false)).rejects.toThrow('harus punya riwayat');
    expect(comparable(await loadCloud(client))).toEqual(before);
  });

  it('menghitung overall di database sama dengan di aplikasi', async () => {
    const r = await db.query<{ overall: string }>('select overall from public.ratings where movie_id = $1', [movie(103)]);
    expect(Number(r.rows[0].overall)).toBe(4.2);
  });

  it('import mengganti seluruh data', async () => {
    await step(() => createSeed(today), true);
  });

  it('akun lain tidak melihat dan tidak bisa mengubah apa pun', async () => {
    const mine = lib;
    await signIn(db, OTHER);
    const theirs = await loadCloud(client);
    expect(theirs.movies).toHaveLength(0);
    const steal: Library = { ...theirs, movies: [mine.movies[0]], watchlist: [{ id: act.newId(), movieId: mine.movies[0].id, seriesId: null, addedAt: now }] };
    await expect(saveCloud(client, theirs, steal, false)).rejects.toThrow();
    await signIn(db, OWNER);
    expect(comparable(await loadCloud(client))).toEqual(comparable(mine));
  });

  it('tanpa login tidak bisa membaca', async () => {
    await db.exec('reset role; set role anon');
    await expect(db.query('select * from public.movies')).rejects.toThrow('permission denied');
    await signIn(db, OWNER);
  });
});
