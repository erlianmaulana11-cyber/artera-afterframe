// Semua angka Overview dan Statistics dihitung dari isi arsip.
import { average, historyOf, movieOverall, seriesOverall } from './rules';
import type { Library } from './types';

export function computeStats(lib: Library, today: string) {
  const watchedEpisodes = new Set(lib.watchHistory.flatMap((w) => (w.episodeId ? [w.episodeId] : [])));
  const watchedMovies = lib.movies.filter((m) => lib.watchHistory.some((w) => w.movieId === m.id));
  const movieById = new Map(lib.movies.map((m) => [m.id, m]));
  const episodeById = new Map(lib.episodes.map((e) => [e.id, e]));

  // Jam menonton menghitung tonton ulang.
  const minutes = lib.watchHistory.reduce(
    (sum, w) => sum + (w.movieId ? movieById.get(w.movieId)!.runtime : episodeById.get(w.episodeId!)!.runtime),
    0,
  );

  const ratedMovies = watchedMovies
    .map((m) => ({ item: m, score: movieOverall(lib, m.id) }))
    .filter((r): r is { item: typeof r.item; score: number } => r.score !== null)
    .sort((a, b) => b.score - a.score);
  const ratedSeries = lib.series
    .map((s) => ({ item: s, score: seriesOverall(lib, s.id) }))
    .filter((r): r is { item: typeof r.item; score: number } => r.score !== null)
    .sort((a, b) => b.score - a.score);

  const watchedTitles = [
    ...watchedMovies.map((m) => ({ genres: m.genres, score: movieOverall(lib, m.id) })),
    ...lib.series
      .filter((s) => historyOf(lib, { kind: 'series', id: s.id }).length > 0)
      .map((s) => ({ genres: s.genres, score: seriesOverall(lib, s.id) })),
  ];
  const genreMap = new Map<string, (number | null)[]>();
  for (const t of watchedTitles) for (const g of t.genres) genreMap.set(g, [...(genreMap.get(g) ?? []), t.score]);
  const genres = [...genreMap]
    .map(([name, scores]) => ({ name, count: scores.length, score: average(scores) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const [year, month] = today.split('-').map(Number);
  const monthly = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(year, month - 1 - (11 - i), 1)).toISOString().slice(0, 7);
    const rows = lib.watchHistory.filter((w) => w.watchedOn.startsWith(d));
    return { month: d, film: rows.filter((w) => w.movieId).length, episode: rows.filter((w) => w.episodeId).length };
  });
  const yearly = [...new Set(lib.watchHistory.map((w) => w.watchedOn.slice(0, 4)))].sort().map((y) => {
    const rows = lib.watchHistory.filter((w) => w.watchedOn.startsWith(y));
    return { year: y, film: rows.filter((w) => w.movieId).length, episode: rows.filter((w) => w.episodeId).length };
  });

  const all = [...ratedMovies, ...ratedSeries].map((r) => r.score);
  const distribution = [1, 2, 3, 4, 5].map((n) => ({
    range: n === 1 ? '0–1' : `${n - 1},1–${n}`,
    jumlah: all.filter((s) => (n === 1 ? s <= 1 : s > n - 1 && s <= n)).length,
  }));

  return {
    moviesWatched: watchedMovies.length,
    seriesCompleted: lib.series.filter((s) => s.status === 'completed').length,
    seriesWatched: lib.series.filter((s) => historyOf(lib, { kind: 'series', id: s.id }).length > 0).length,
    episodesWatched: watchedEpisodes.size,
    hours: Math.round(minutes / 60),
    movieAverage: average(ratedMovies.map((r) => r.score)),
    seriesAverage: average(ratedSeries.map((r) => r.score)),
    ratedMovies,
    ratedSeries,
    mostWatchedGenre: genres[0]?.name ?? null,
    highestRatedGenre: [...genres].filter((g) => g.score !== null).sort((a, b) => b.score! - a.score!)[0]?.name ?? null,
    genres,
    monthly,
    yearly,
    distribution,
  };
}
