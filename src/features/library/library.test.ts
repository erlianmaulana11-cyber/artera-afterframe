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
const M = (tmdbId: number) => seed.movies.find((m) => m.tmdbId === tmdbId)!.id;
const S = (tmdbId: number) => seed.series.find((x) => x.tmdbId === tmdbId)!.id;
const SN = (tmdbId: number, n: number) => seed.seasons.find((x) => x.seriesId === S(tmdbId) && x.seasonNumber === n)!.id;
const EP = (tmdbId: number, n: number, e: number) => seed.episodes.find((x) => x.seasonId === SN(tmdbId, n) && x.episodeNumber === e)!.id;
const s = (story: number | null, acting: number | null, visual: number | null, sound: number | null, enjoyment: number | null) =>
  ({ story, acting, visual, sound, enjoyment });

describe('rating', () => {
  it('overall hanya muncul jika lima aspek terisi', () => {
    expect(overallOf(s(4, 0, null, null, null))).toBeNull();
    expect(overallOf(s(4, 0, 4.5, 3, 5))).toBe(3.3);
  });
  it('menolak kenaikan selain 0,5', () => {
    expect(() => act.setRating(seed, { movieId: M(101) }, s(4.25, 1, 1, 1, 1))).toThrow();
  });
  it('overall series hanya dari season lengkap dan bukan Season 0', () => {
    let lib = act.setRating(seed, { seasonId: SN(201, 0) }, s(1, 1, 1, 1, 1));
    expect(seriesOverall(lib, S(201))).toBe(4.3);
    lib = { ...lib, seasons: lib.seasons.map((x) => (x.id === SN(201, 1) ? { ...x, removedAt: now } : x)) };
    expect(seriesOverall(lib, S(201))).toBe(4.3); // season hilang dari TMDB tetap dihitung
  });
});

describe('progress', () => {
  it('mengabaikan Season 0', () => {
    expect(seriesProgress(seed, S(201), today)).toMatchObject({ done: 10, total: 12 });
  });
  it('tidak menghitung episode yang belum rilis', () => {
    expect(seriesProgress(seed, S(203), today)).toMatchObject({ done: 3, total: 6 });
    expect(() => act.logEpisodes(seed, [EP(203, 1, 8)], today, today, now)).toThrow();
  });
  it('menghitung episode tanpa tanggal hanya jika ditonton', () => {
    expect(seriesProgress(seed, S(204), today)).toMatchObject({ done: 5, total: 5 });
    const entry = seed.watchHistory.find((w) => w.episodeId === EP(204, 1, 5))!;
    const lib = act.removeHistory(seed, [entry.id], now);
    expect(seriesProgress(lib, S(204), today)).toMatchObject({ done: 4, total: 4 });
  });
});

describe('watchlist dan riwayat', () => {
  it('menonton mengeluarkan film dari Watchlist dan tidak bisa dimasukkan lagi', () => {
    const lib = act.logMovie(seed, M(108), today);
    expect(lib.watchlist.some((w) => w.movieId === M(108))).toBe(false);
    expect(() => act.addToWatchlist(lib, { kind: 'movie', id: M(108) }, now)).toThrow();
  });
  it('menonton episode mengubah Plan to Watch menjadi Watching', () => {
    const lib = act.logEpisodes(seed, [EP(205, 1, 1)], today, today, now);
    expect(lib.series.find((x) => x.id === S(205))!.status).toBe('watching');
    expect(lib.watchlist.some((w) => w.seriesId === S(205))).toBe(false);
    expect(() => act.setStatus(lib, S(205), 'plan_to_watch', now)).toThrow();
  });
  it('riwayat terakhir butuh pilihan', () => {
    const entry = seed.watchHistory.find((w) => w.movieId === M(101))!;
    expect(() => act.removeHistory(seed, [entry.id], now)).toThrow();
    const moved = act.removeHistory(seed, [entry.id], now, 'watchlist');
    expect(moved.watchlist.some((w) => w.movieId === M(101))).toBe(true);
    expect(moved.ratings.some((r) => r.movieId === M(101))).toBe(true);
    const deleted = act.removeHistory(seed, [entry.id], now, 'delete');
    expect(deleted.movies.some((m) => m.id === M(101))).toBe(false);
    expect(deleted.reviews.some((r) => r.movieId === M(101))).toBe(false);
  });
  it('menghapus series dari Watchlist: dihapus, atau On Hold jika punya catatan', () => {
    const ref = { kind: 'series' as const, id: S(205) };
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
    const broken = { ...seed, watchlist: [...seed.watchlist, { id: 'x', movieId: M(101), seriesId: null, addedAt: now }] };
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
