import { describe, expect, it } from 'vitest';
import * as act from './actions';
import { parseBackup, toCsv, toJson } from './backup';
import { MOVIES, SERIES } from './catalog';
import { overallOf, seriesOverall, seriesProgress } from './rules';
import { createSeed } from './seed';
import { computeStats } from './stats';

const today = '2026-12-22';
const now = `${today}T00:00:00.000Z`;
const seed = createSeed(today);
const s = (story: number | null, acting: number | null, visual: number | null, sound: number | null, enjoyment: number | null) =>
  ({ story, acting, visual, sound, enjoyment });

describe('rating', () => {
  it('overall hanya muncul jika lima aspek terisi', () => {
    expect(overallOf(s(4, 0, null, null, null))).toBeNull();
    expect(overallOf(s(4, 0, 4.5, 3, 5))).toBe(3.3);
  });
  it('menolak kenaikan selain 0,5', () => {
    expect(() => act.setRating(seed, { movieId: 'movie-101' }, s(4.25, 1, 1, 1, 1))).toThrow();
  });
  it('overall series hanya dari season lengkap dan bukan Season 0', () => {
    let lib = act.setRating(seed, { seasonId: 'series-201-s0' }, s(1, 1, 1, 1, 1));
    expect(seriesOverall(lib, 'series-201')).toBe(4.3);
    lib = { ...lib, seasons: lib.seasons.map((x) => (x.id === 'series-201-s1' ? { ...x, removedAt: now } : x)) };
    expect(seriesOverall(lib, 'series-201')).toBe(4.3); // season hilang dari TMDB tetap dihitung
  });
});

describe('progress', () => {
  it('mengabaikan Season 0', () => {
    expect(seriesProgress(seed, 'series-201', today)).toMatchObject({ done: 10, total: 12 });
  });
  it('tidak menghitung episode yang belum rilis', () => {
    expect(seriesProgress(seed, 'series-203', today)).toMatchObject({ done: 3, total: 6 });
    expect(() => act.logEpisodes(seed, ['series-203-s1-e8'], today, today, now)).toThrow();
  });
  it('menghitung episode tanpa tanggal hanya jika ditonton', () => {
    expect(seriesProgress(seed, 'series-204', today)).toMatchObject({ done: 5, total: 5 });
    const entry = seed.watchHistory.find((w) => w.episodeId === 'series-204-s1-e5')!;
    const lib = act.removeHistory(seed, [entry.id], now);
    expect(seriesProgress(lib, 'series-204', today)).toMatchObject({ done: 4, total: 4 });
  });
});

describe('watchlist dan riwayat', () => {
  it('menonton mengeluarkan film dari Watchlist dan tidak bisa dimasukkan lagi', () => {
    const lib = act.logMovie(seed, 'movie-108', today);
    expect(lib.watchlist.some((w) => w.movieId === 'movie-108')).toBe(false);
    expect(() => act.addToWatchlist(lib, { kind: 'movie', id: 'movie-108' }, now)).toThrow();
  });
  it('menonton episode mengubah Plan to Watch menjadi Watching', () => {
    const lib = act.logEpisodes(seed, ['series-205-s1-e1'], today, today, now);
    expect(lib.series.find((x) => x.id === 'series-205')!.status).toBe('watching');
    expect(lib.watchlist.some((w) => w.seriesId === 'series-205')).toBe(false);
    expect(() => act.setStatus(lib, 'series-205', 'plan_to_watch', now)).toThrow();
  });
  it('riwayat terakhir butuh pilihan', () => {
    const entry = seed.watchHistory.find((w) => w.movieId === 'movie-101')!;
    expect(() => act.removeHistory(seed, [entry.id], now)).toThrow();
    const moved = act.removeHistory(seed, [entry.id], now, 'watchlist');
    expect(moved.watchlist.some((w) => w.movieId === 'movie-101')).toBe(true);
    expect(moved.ratings.some((r) => r.movieId === 'movie-101')).toBe(true);
    const deleted = act.removeHistory(seed, [entry.id], now, 'delete');
    expect(deleted.movies.some((m) => m.id === 'movie-101')).toBe(false);
    expect(deleted.reviews.some((r) => r.movieId === 'movie-101')).toBe(false);
  });
  it('menghapus series dari Watchlist: dihapus, atau On Hold jika punya catatan', () => {
    const ref = { kind: 'series' as const, id: 'series-205' };
    expect(act.removeFromWatchlist(seed, ref, now).series.some((x) => x.id === ref.id)).toBe(false);
    const kept = act.removeFromWatchlist(act.toggleFavorite(seed, ref, now), ref, now);
    expect(kept.series.find((x) => x.id === ref.id)!.status).toBe('on_hold');
  });
  it('menolak judul ganda', () => {
    expect(() => act.addMovie(seed, MOVIES[0], today, now)).toThrow();
    expect(() => act.addSeries(seed, SERIES[0], 'watching', now)).toThrow();
  });
});

describe('cadangan dan statistik', () => {
  it('export lalu import menghasilkan data yang sama', () => {
    expect(parseBackup(toJson(seed, now))).toEqual(seed);
  });
  it('menolak file yang melanggar aturan', () => {
    expect(() => parseBackup('bukan json')).toThrow();
    const broken = { ...seed, watchlist: [...seed.watchlist, { id: 'x', movieId: 'movie-101', seriesId: null, addedAt: now }] };
    expect(() => parseBackup(toJson(broken, now))).toThrow();
  });
  it('CSV menetralkan teks yang mirip rumus', () => {
    const lib = { ...seed, movies: seed.movies.map((m, i) => (i === 0 ? { ...m, title: '=1+1' } : m)) };
    expect(toCsv(lib)).toContain(`"'=1+1"`);
  });
  it('statistik berasal dari data', () => {
    const stats = computeStats(seed, today);
    expect(stats.moviesWatched).toBe(12);
    expect(stats.seriesCompleted).toBe(1);
  });
});
