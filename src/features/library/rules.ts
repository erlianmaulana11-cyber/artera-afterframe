// Aturan hitungan dari Phase 1. Semua fungsi di sini murni (tidak mengubah data),
// sehingga mudah diuji. Di Phase 3 aturan yang sama ditegakkan database.
import { ASPECTS, type AspectScores, type Episode, type Library, type TitleRef } from './types';

export function filledCount(scores: AspectScores | undefined): number {
  return scores ? ASPECTS.filter((a) => scores[a] !== null).length : 0;
}

/** Overall hanya ada jika kelima aspek terisi. Nilai 0 sah, kosong = belum dinilai. */
export function overallOf(scores: AspectScores | undefined): number | null {
  if (!scores || filledCount(scores) < ASPECTS.length) return null;
  const sum = ASPECTS.reduce((total, a) => total + (scores[a] as number), 0);
  return Math.round(sum * 2) / 10; // sama dengan sum / 5, satu desimal
}

export function average(values: (number | null)[]): number | null {
  const known = values.filter((v): v is number => v !== null);
  if (known.length === 0) return null;
  const tenths = known.reduce((total, v) => total + Math.round(v * 10), 0);
  return Math.round(tenths / known.length) / 10;
}

export function movieOverall(lib: Library, movieId: string): number | null {
  return overallOf(lib.ratings.find((r) => r.movieId === movieId));
}

export function seasonOverall(lib: Library, seasonId: string): number | null {
  return overallOf(lib.ratings.find((r) => r.seasonId === seasonId));
}

/** Rata-rata season lengkap. Season 0 tidak dihitung; season yang hilang dari TMDB tetap dihitung. */
export function seriesOverall(lib: Library, seriesId: string): number | null {
  return average(
    lib.seasons
      .filter((s) => s.seriesId === seriesId && s.seasonNumber > 0)
      .map((s) => seasonOverall(lib, s.id)),
  );
}

export function titleOverall(lib: Library, ref: TitleRef): number | null {
  return ref.kind === 'movie' ? movieOverall(lib, ref.id) : seriesOverall(lib, ref.id);
}

export function seasonsOf(lib: Library, seriesId: string) {
  return lib.seasons
    .filter((s) => s.seriesId === seriesId)
    .sort((a, b) => (a.seasonNumber || 999) - (b.seasonNumber || 999));
}

export function episodesOf(lib: Library, seasonId: string) {
  return lib.episodes
    .filter((e) => e.seasonId === seasonId)
    .sort((a, b) => a.episodeNumber - b.episodeNumber);
}

export function watchedEpisodeIds(lib: Library): Set<string> {
  return new Set(lib.watchHistory.flatMap((w) => (w.episodeId ? [w.episodeId] : [])));
}

export function isUnreleased(episode: Episode, today: string): boolean {
  return episode.airDate !== null && episode.airDate > today;
}

/** Sudah tayang: dihitung. Tanpa tanggal: hanya jika ditonton. Belum rilis: tidak. */
export function countsForProgress(episode: Episode, watched: boolean, today: string): boolean {
  if (episode.removedAt || isUnreleased(episode, today)) return false;
  return episode.airDate !== null || watched;
}

export function seriesProgress(lib: Library, seriesId: string, today: string) {
  const watched = watchedEpisodeIds(lib);
  const seasonIds = new Set(
    lib.seasons
      .filter((s) => s.seriesId === seriesId && s.seasonNumber > 0 && !s.removedAt)
      .map((s) => s.id),
  );
  let done = 0;
  let total = 0;
  for (const episode of lib.episodes) {
    if (!seasonIds.has(episode.seasonId)) continue;
    if (!countsForProgress(episode, watched.has(episode.id), today)) continue;
    total += 1;
    if (watched.has(episode.id)) done += 1;
  }
  return { done, total, percent: total === 0 ? null : Math.floor((done / total) * 100) };
}

export function episodeIdsOfSeries(lib: Library, seriesId: string): Set<string> {
  const seasonIds = new Set(lib.seasons.filter((s) => s.seriesId === seriesId).map((s) => s.id));
  return new Set(lib.episodes.filter((e) => seasonIds.has(e.seasonId)).map((e) => e.id));
}

export function historyOf(lib: Library, ref: TitleRef) {
  if (ref.kind === 'movie') return lib.watchHistory.filter((w) => w.movieId === ref.id);
  const ids = episodeIdsOfSeries(lib, ref.id);
  return lib.watchHistory.filter((w) => w.episodeId && ids.has(w.episodeId));
}

export function lastWatchedOn(lib: Library, ref: TitleRef): string | null {
  return historyOf(lib, ref).reduce<string | null>(
    (latest, w) => (!latest || w.watchedOn > latest ? w.watchedOn : latest),
    null,
  );
}

export function isFavorite(lib: Library, ref: TitleRef): boolean {
  return lib.favorites.some((f) => (ref.kind === 'movie' ? f.movieId : f.seriesId) === ref.id);
}

/** Punya rating, review, atau favorit. */
export function hasRecords(lib: Library, ref: TitleRef): boolean {
  if (isFavorite(lib, ref)) return true;
  if (ref.kind === 'movie') {
    return lib.ratings.some((r) => r.movieId === ref.id) || lib.reviews.some((r) => r.movieId === ref.id);
  }
  const seasonIds = new Set(lib.seasons.filter((s) => s.seriesId === ref.id).map((s) => s.id));
  return (
    lib.ratings.some((r) => r.seasonId && seasonIds.has(r.seasonId)) ||
    lib.reviews.some((r) => r.seriesId === ref.id || (r.seasonId && seasonIds.has(r.seasonId)))
  );
}
