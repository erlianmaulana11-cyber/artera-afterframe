// Export dan import cadangan (format JSON berversi, sesuai Phase 1).
import { historyOf, titleOverall } from './rules';
import { ASPECTS, type Library } from './types';

const FORMAT = 'artera-afterframe';
const VERSION = 1;
const TABLES = [
  'movies', 'series', 'seasons', 'episodes', 'watchHistory', 'ratings', 'reviews', 'watchlist', 'favorites',
] as const;

export function toJson(lib: Library, now: string): string {
  return JSON.stringify({ format: FORMAT, version: VERSION, exported_at: now, data: lib }, null, 2);
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`Import dibatalkan: ${message}`);
}

const unique = (keys: string[]) => new Set(keys).size === keys.length;

/** Memeriksa seluruh isi file dulu. Data lama baru diganti jika semuanya lolos. */
export function parseBackup(text: string): Library {
  let file: any;
  try {
    file = JSON.parse(text);
  } catch {
    check(false, 'file bukan JSON yang valid.');
  }
  check(file?.format === FORMAT, 'ini bukan file cadangan AFTERFRAME.');
  check(file.version === VERSION, `versi ${file.version} tidak didukung.`);
  const data = file.data as Library;
  check(data?.profile?.displayName !== undefined, 'data profil tidak ada.');
  for (const t of TABLES) check(Array.isArray(data[t]), `bagian "${t}" tidak ada.`);
  for (const t of TABLES) check(unique(data[t].map((r: { id: string }) => r.id)), `ada ID ganda di "${t}".`);

  // Cadangan lama belum punya kolom gambar TMDB.
  for (const t of [...data.movies, ...data.series]) {
    t.posterPath ??= null;
    t.backdropPath ??= null;
  }
  for (const s of data.series) s.lastSyncedAt ??= null;

  const movies = new Set(data.movies.map((m) => m.id));
  const series = new Set(data.series.map((s) => s.id));
  const seasons = new Set(data.seasons.map((s) => s.id));
  const episodes = new Set(data.episodes.map((e) => e.id));
  check(data.seasons.every((s) => series.has(s.seriesId)), 'ada season tanpa series.');
  check(data.episodes.every((e) => seasons.has(e.seasonId)), 'ada episode tanpa season.');

  // Setiap catatan menunjuk tepat satu target yang benar-benar ada.
  const sets = { movieId: movies, seriesId: series, seasonId: seasons, episodeId: episodes };
  const oneTarget = (rows: any[], keys: (keyof typeof sets)[]) =>
    rows.every((r) => {
      const used = keys.filter((k) => r[k]);
      return used.length === 1 && sets[used[0]].has(r[used[0]]);
    });
  check(oneTarget(data.watchHistory, ['movieId', 'episodeId']), 'riwayat tontonan tidak cocok.');
  check(oneTarget(data.ratings, ['movieId', 'seasonId']), 'rating tidak cocok.');
  check(oneTarget(data.reviews, ['movieId', 'seriesId', 'seasonId']), 'review tidak cocok.');
  check(oneTarget(data.watchlist, ['movieId', 'seriesId']), 'Watchlist tidak cocok.');
  check(oneTarget(data.favorites, ['movieId', 'seriesId']), 'favorit tidak cocok.');

  const validScore = (v: unknown) => v === null || (typeof v === 'number' && v >= 0 && v <= 5 && Number.isInteger(v * 2));
  check(data.ratings.every((r) => ASPECTS.every((a) => validScore(r[a]))), 'ada nilai rating di luar 0 sampai 5.');

  const key = (r: any) => String(r.movieId ?? r.seriesId ?? r.seasonId ?? r.episodeId);
  for (const t of ['ratings', 'reviews', 'watchlist', 'favorites'] as const) {
    check(unique(data[t].map(key)), `satu judul muncul dua kali di "${t}".`);
  }
  check(unique(data.watchHistory.map((w) => `${key(w)}|${w.watchedOn}`)), 'ada riwayat ganda.');

  for (const m of data.movies) {
    const watched = data.watchHistory.some((w) => w.movieId === m.id);
    const listed = data.watchlist.some((w) => w.movieId === m.id);
    check(watched !== listed, `"${m.title}" harus ada di riwayat atau Watchlist, tidak keduanya.`);
  }
  for (const s of data.series) {
    const listed = data.watchlist.some((w) => w.seriesId === s.id);
    check(listed === (s.status === 'plan_to_watch'), `status "${s.title}" tidak cocok dengan Watchlist.`);
    check(!listed || historyOf(data, { kind: 'series', id: s.id }).length === 0, `"${s.title}" punya riwayat tetapi masih Plan to Watch.`);
  }
  return data;
}

export function toCsv(lib: Library): string {
  const cell = (v: unknown) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // cegah teks dibaca sebagai rumus di spreadsheet
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = [['jenis', 'judul', 'status', 'overall', 'jumlah_tontonan']];
  const titles = [
    ...lib.movies.map((m) => ({ kind: 'movie' as const, id: m.id, title: m.title, status: '' })),
    ...lib.series.map((s) => ({ kind: 'series' as const, id: s.id, title: s.title, status: s.status })),
  ];
  for (const t of titles) {
    rows.push([t.kind, t.title, t.status, String(titleOverall(lib, t) ?? ''), String(historyOf(lib, t).length)]);
  }
  return rows.map((r) => r.map(cell).join(',')).join('\n');
}
