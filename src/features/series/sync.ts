// Menerapkan data terbaru TMDB ke arsip, mengikuti aturan Phase 1.
// Season dan episode dikenali dari tmdbId. Yang hilang ditandai, tidak dihapus.
import { newId, type CatalogSeries } from '../library/actions';
import type { Episode, Library, Season } from '../library/types';

const GENERIC = /^(episode|chapter|part|ep\.?)\s*\d+$|^tba$/i;

export function syncSeries(lib: Library, seriesId: string, fresh: CatalogSeries): Library {
  const series = lib.series.find((s) => s.id === seriesId);
  if (!series || series.tmdbId !== fresh.tmdbId) return lib;
  const at = fresh.fetchedAt;
  if (!at) throw new Error('Data TMDB tidak lengkap.');
  if (series.lastSyncedAt && at < series.lastSyncedAt) throw new Error('Data ini lebih lama dari sinkronisasi terakhir.');

  const oldSeasons = lib.seasons.filter((s) => s.seriesId === seriesId);
  const oldSeasonIds = new Set(oldSeasons.map((s) => s.id));
  const oldEpisodes = lib.episodes.filter((e) => oldSeasonIds.has(e.seasonId));
  const seasonByTmdb = new Map(oldSeasons.map((s) => [s.tmdbId, s]));
  const episodeByTmdb = new Map(oldEpisodes.map((e) => [e.tmdbId, e]));

  const seasons: Season[] = [];
  const episodes: Episode[] = [];
  const added: Episode[] = [];
  for (const s of fresh.seasons) {
    const seasonId = seasonByTmdb.get(s.tmdbId!)?.id ?? newId();
    seasons.push({ id: seasonId, seriesId, tmdbId: s.tmdbId!, seasonNumber: s.seasonNumber, name: s.name, removedAt: null });
    for (const e of s.episodes) {
      const known = episodeByTmdb.get(e.tmdbId!);
      const episode: Episode = { ...e, tmdbId: e.tmdbId!, id: known?.id ?? newId(), seasonId, removedAt: null };
      episodes.push(episode);
      if (!known) added.push(episode);
    }
  }
  const present = new Set(episodes.map((e) => e.tmdbId));
  const presentSeasons = new Set(seasons.map((s) => s.tmdbId));
  const gone = oldEpisodes.filter((e) => !present.has(e.tmdbId));
  for (const e of gone) episodes.push({ ...e, removedAt: e.removedAt ?? at });
  for (const s of oldSeasons) if (!presentSeasons.has(s.tmdbId)) seasons.push({ ...s, removedAt: s.removedAt ?? at });

  // TMDB mengganti ID: dicocokkan otomatis hanya jika sangat yakin.
  const numberOf = (seasonId: string, list: Season[]) => list.find((s) => s.id === seasonId)!.seasonNumber;
  const replacement = new Map<string, Episode>();
  for (const old of gone) {
    const candidates = added.filter((n) =>
      numberOf(n.seasonId, seasons) === numberOf(old.seasonId, oldSeasons) && n.episodeNumber === old.episodeNumber);
    if (candidates.length !== 1) continue;
    const [next] = candidates;
    const same = next.title.trim().toLowerCase() === old.title.trim().toLowerCase() && !GENERIC.test(old.title.trim());
    const dates = !old.airDate || !next.airDate || old.airDate === next.airDate;
    if (same && dates) replacement.set(old.id, next);
  }

  // Rating dan review season ikut pindah hanya jika semua episodenya pindah ke satu season yang sama.
  const seasonMove = new Map<string, string>();
  for (const s of oldSeasons) {
    if (presentSeasons.has(s.tmdbId)) continue;
    const targets = oldEpisodes
      .filter((e) => e.seasonId === s.id)
      .map((e) => (present.has(e.tmdbId) ? episodes.find((n) => n.id === e.id)! : replacement.get(e.id))?.seasonId);
    const [first] = targets;
    if (!first || targets.some((t) => t !== first)) continue;
    const busy = lib.ratings.some((r) => r.seasonId === first) || lib.reviews.some((r) => r.seasonId === first);
    if (!busy) seasonMove.set(s.id, first);
  }
  const moveSeason = <T extends { seasonId: string | null }>(rows: T[]) =>
    rows.map((r) => (r.seasonId && seasonMove.has(r.seasonId) ? { ...r, seasonId: seasonMove.get(r.seasonId)! } : r));

  const seriesEpisodeIds = new Set(oldEpisodes.map((e) => e.id));
  return {
    ...lib,
    series: lib.series.map((s) => (s.id === seriesId
      ? {
          ...s, title: fresh.title, originalTitle: fresh.originalTitle, synopsis: fresh.synopsis,
          firstAirDate: fresh.firstAirDate, genres: fresh.genres,
          posterPath: fresh.posterPath ?? null, backdropPath: fresh.backdropPath ?? null, lastSyncedAt: at,
        }
      : s)),
    seasons: [...lib.seasons.filter((s) => !oldSeasonIds.has(s.id)), ...seasons],
    episodes: [...lib.episodes.filter((e) => !seriesEpisodeIds.has(e.id)), ...episodes],
    watchHistory: lib.watchHistory.map((w) => {
      const next = w.episodeId ? replacement.get(w.episodeId) : undefined;
      return next ? { ...w, episodeId: next.id } : w;
    }),
    ratings: moveSeason(lib.ratings),
    reviews: moveSeason(lib.reviews),
  };
}

/** Pencocokan manual: riwayat episode lama dipindah ke episode pengganti. */
export function matchEpisode(lib: Library, oldId: string, newEpisodeId: string): Library {
  if (lib.watchHistory.some((w) => w.episodeId === newEpisodeId)) {
    throw new Error('Episode tujuan sudah punya riwayat.');
  }
  return { ...lib, watchHistory: lib.watchHistory.map((w) => (w.episodeId === oldId ? { ...w, episodeId: newEpisodeId } : w)) };
}

/** Memindahkan rating dan review season. Jika tujuan sudah punya, `keep` menentukan yang dipertahankan. */
export function moveSeasonRecords(lib: Library, fromId: string, toId: string, keep: 'old' | 'new' = 'old'): Library {
  const merge = <T extends { seasonId: string | null }>(rows: T[]): T[] => {
    const hasOld = rows.some((r) => r.seasonId === fromId);
    const hasNew = rows.some((r) => r.seasonId === toId);
    if (!hasOld) return rows;
    if (hasNew && keep === 'new') return rows.filter((r) => r.seasonId !== fromId);
    return rows.filter((r) => r.seasonId !== toId).map((r) => (r.seasonId === fromId ? { ...r, seasonId: toId } : r));
  };
  return { ...lib, ratings: merge(lib.ratings), reviews: merge(lib.reviews) };
}
