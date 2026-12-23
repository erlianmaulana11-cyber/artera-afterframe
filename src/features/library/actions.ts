// Semua perubahan data. Tiap fungsi menerima Library dan mengembalikan Library baru.
// Kalau melanggar aturan, fungsi melempar Error dan tidak ada yang berubah.
import { episodeIdsOfSeries, hasRecords, historyOf, isUnreleased } from './rules';
import {
  ASPECTS,
  type AspectScores,
  type Episode,
  type Library,
  type Movie,
  type Profile,
  type ReviewText,
  type Season,
  type Series,
  type SeriesStatus,
  type TitleRef,
} from './types';

type Images = { posterPath?: string | null; backdropPath?: string | null };
export type CatalogMovie = Omit<Movie, 'id' | 'createdAt' | 'updatedAt' | keyof Images> & Images;
export type CatalogSeries = Omit<Series, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'lastSyncedAt' | keyof Images> & Images & {
  /** Diisi server saat data diambil dari TMDB. */
  fetchedAt?: string;
  seasons: {
    tmdbId?: number;
    seasonNumber: number;
    name: string;
    episodes: (Omit<Episode, 'id' | 'seasonId' | 'tmdbId' | 'removedAt'> & { tmdbId?: number })[];
  }[];
};

// crypto.randomUUID tidak ada di halaman http selain localhost (misalnya dibuka dari HP lewat IP laptop),
// jadi UUID v4 dibuat dari getRandomValues yang selalu tersedia.
export function newId(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (n) => n.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const sameTitle = (ref: TitleRef) => (row: { movieId: string | null; seriesId: string | null }) =>
  (ref.kind === 'movie' ? row.movieId : row.seriesId) === ref.id;

const target = (ref: TitleRef) => ({
  movieId: ref.kind === 'movie' ? ref.id : null,
  seriesId: ref.kind === 'series' ? ref.id : null,
});

export function addMovie(lib: Library, item: CatalogMovie, watchedOn: string | null, now: string, id = newId()): Library {
  if (lib.movies.some((m) => m.tmdbId === item.tmdbId)) throw new Error('Film ini sudah ada di arsip.');
  const movie: Movie = { ...item, posterPath: item.posterPath ?? null, backdropPath: item.backdropPath ?? null, id, createdAt: now, updatedAt: now };
  const next = { ...lib, movies: [...lib.movies, movie] };
  // Film selalu disimpan sekaligus dengan riwayat atau entri Watchlist.
  return watchedOn
    ? logMovie(next, movie.id, watchedOn)
    : addToWatchlist(next, { kind: 'movie', id: movie.id }, now);
}

export function addSeries(lib: Library, item: CatalogSeries, status: SeriesStatus, now: string, id = newId()): Library {
  if (lib.series.some((s) => s.tmdbId === item.tmdbId)) throw new Error('Series ini sudah ada di arsip.');
  const { seasons: catalogSeasons, fetchedAt, ...meta } = item;
  const series: Series = {
    ...meta, posterPath: item.posterPath ?? null, backdropPath: item.backdropPath ?? null, lastSyncedAt: fetchedAt ?? null,
    id, status: 'on_hold', createdAt: now, updatedAt: now,
  };
  const seasons: Season[] = [];
  const episodes: Episode[] = [];
  for (const s of catalogSeasons) {
    const seasonId = newId();
    seasons.push({ id: seasonId, seriesId: series.id, tmdbId: s.tmdbId ?? item.tmdbId * 100 + s.seasonNumber, seasonNumber: s.seasonNumber, name: s.name, removedAt: null });
    for (const e of s.episodes) {
      episodes.push({ ...e, id: newId(), seasonId, tmdbId: e.tmdbId ?? item.tmdbId * 100000 + s.seasonNumber * 1000 + e.episodeNumber, removedAt: null });
    }
  }
  const next = {
    ...lib,
    series: [...lib.series, series],
    seasons: [...lib.seasons, ...seasons],
    episodes: [...lib.episodes, ...episodes],
  };
  return setStatus(next, series.id, status, now);
}

export function setStatus(lib: Library, seriesId: string, status: SeriesStatus, now: string): Library {
  const ref: TitleRef = { kind: 'series', id: seriesId };
  if (status === 'plan_to_watch' && historyOf(lib, ref).length > 0) {
    throw new Error('Series yang sudah punya riwayat tontonan tidak bisa menjadi Plan to Watch.');
  }
  // Watchlist berisi series jika dan hanya jika statusnya Plan to Watch.
  let watchlist = lib.watchlist;
  const listed = watchlist.some(sameTitle(ref));
  if (status === 'plan_to_watch' && !listed) {
    watchlist = [...watchlist, { id: newId(), ...target(ref), addedAt: now }];
  } else if (status !== 'plan_to_watch' && listed) {
    watchlist = watchlist.filter((w) => !sameTitle(ref)(w));
  }
  return {
    ...lib,
    watchlist,
    series: lib.series.map((s) => (s.id === seriesId ? { ...s, status, updatedAt: now } : s)),
  };
}

export function addToWatchlist(lib: Library, ref: TitleRef, now: string): Library {
  if (ref.kind === 'series') return setStatus(lib, ref.id, 'plan_to_watch', now);
  if (historyOf(lib, ref).length > 0) throw new Error('Film yang sudah ditonton tidak bisa masuk Watchlist.');
  if (lib.watchlist.some(sameTitle(ref))) return lib;
  return { ...lib, watchlist: [...lib.watchlist, { id: newId(), ...target(ref), addedAt: now }] };
}

/** Film tanpa riwayat ikut dihapus. Series dengan catatan menjadi On Hold. */
export function removeFromWatchlist(lib: Library, ref: TitleRef, now: string): Library {
  if (ref.kind === 'movie') return deleteTitle(lib, ref);
  return hasRecords(lib, ref) ? setStatus(lib, ref.id, 'on_hold', now) : deleteTitle(lib, ref);
}

export function logMovie(lib: Library, movieId: string, watchedOn: string): Library {
  if (!watchedOn) throw new Error('Tanggal tonton wajib diisi.');
  const duplicate = lib.watchHistory.some((w) => w.movieId === movieId && w.watchedOn === watchedOn);
  return {
    ...lib,
    watchHistory: duplicate
      ? lib.watchHistory
      : [...lib.watchHistory, { id: newId(), movieId, episodeId: null, watchedOn }],
    watchlist: lib.watchlist.filter((w) => w.movieId !== movieId),
  };
}

export function logEpisodes(lib: Library, episodeIds: string[], watchedOn: string, today: string, now: string): Library {
  if (!watchedOn) throw new Error('Tanggal tonton wajib diisi.');
  const have = new Set(lib.watchHistory.filter((w) => w.watchedOn === watchedOn).map((w) => w.episodeId));
  const chosen = lib.episodes.filter((e) => episodeIds.includes(e.id));
  if (chosen.some((e) => isUnreleased(e, today))) throw new Error('Episode yang belum rilis tidak bisa ditandai.');
  const added = chosen
    .filter((e) => !have.has(e.id))
    .map((e) => ({ id: newId(), movieId: null, episodeId: e.id, watchedOn }));
  let next: Library = { ...lib, watchHistory: [...lib.watchHistory, ...added] };
  const seriesIds = new Set(
    chosen.map((e) => next.seasons.find((s) => s.id === e.seasonId)!.seriesId),
  );
  for (const seriesId of seriesIds) {
    if (next.series.find((s) => s.id === seriesId)?.status === 'plan_to_watch') {
      next = setStatus(next, seriesId, 'watching', now);
    }
  }
  return next;
}

export function setWatchDate(lib: Library, entryId: string, watchedOn: string, today: string): Library {
  const entry = lib.watchHistory.find((w) => w.id === entryId);
  if (!entry || !watchedOn) throw new Error('Tanggal tonton wajib diisi.');
  if (watchedOn > today) throw new Error('Tanggal tonton tidak boleh di masa depan.');
  const taken = lib.watchHistory.some(
    (w) => w.id !== entryId && w.movieId === entry.movieId && w.episodeId === entry.episodeId && w.watchedOn === watchedOn,
  );
  if (taken) throw new Error('Sudah ada catatan tontonan di tanggal itu.');
  return { ...lib, watchHistory: lib.watchHistory.map((w) => (w.id === entryId ? { ...w, watchedOn } : w)) };
}

/** Judul yang akan kehilangan seluruh riwayatnya jika entri ini dihapus. */
export function titleLosingHistory(lib: Library, entryIds: string[]): TitleRef | null {
  const removing = new Set(entryIds);
  const entry = lib.watchHistory.find((w) => removing.has(w.id));
  if (!entry) return null;
  let ref: TitleRef;
  if (entry.movieId) {
    ref = { kind: 'movie', id: entry.movieId };
  } else {
    const episode = lib.episodes.find((e) => e.id === entry.episodeId)!;
    ref = { kind: 'series', id: lib.seasons.find((s) => s.id === episode.seasonId)!.seriesId };
  }
  return historyOf(lib, ref).every((w) => removing.has(w.id)) ? ref : null;
}

/** Jika riwayat terakhir ikut terhapus, `resolution` wajib diisi. */
export function removeHistory(
  lib: Library,
  entryIds: string[],
  now: string,
  resolution?: 'watchlist' | 'delete',
): Library {
  const orphan = titleLosingHistory(lib, entryIds);
  if (orphan && !resolution) throw new Error('Pilih dulu: pindahkan ke Watchlist atau hapus judul.');
  if (orphan && resolution === 'delete') return deleteTitle(lib, orphan);
  const removing = new Set(entryIds);
  const next = { ...lib, watchHistory: lib.watchHistory.filter((w) => !removing.has(w.id)) };
  return orphan ? addToWatchlist(next, orphan, now) : next;
}

export function deleteTitle(lib: Library, ref: TitleRef): Library {
  const seasonIds = new Set(
    ref.kind === 'series' ? lib.seasons.filter((s) => s.seriesId === ref.id).map((s) => s.id) : [],
  );
  const episodeIds = ref.kind === 'series' ? episodeIdsOfSeries(lib, ref.id) : new Set<string>();
  const movieId = ref.kind === 'movie' ? ref.id : null;
  const seriesId = ref.kind === 'series' ? ref.id : null;
  return {
    ...lib,
    movies: lib.movies.filter((m) => m.id !== movieId),
    series: lib.series.filter((s) => s.id !== seriesId),
    seasons: lib.seasons.filter((s) => !seasonIds.has(s.id)),
    episodes: lib.episodes.filter((e) => !episodeIds.has(e.id)),
    watchHistory: lib.watchHistory.filter(
      (w) => !(movieId && w.movieId === movieId) && !(w.episodeId && episodeIds.has(w.episodeId)),
    ),
    ratings: lib.ratings.filter(
      (r) => !(movieId && r.movieId === movieId) && !(r.seasonId && seasonIds.has(r.seasonId)),
    ),
    reviews: lib.reviews.filter(
      (r) =>
        !(movieId && r.movieId === movieId) &&
        !(seriesId && r.seriesId === seriesId) &&
        !(r.seasonId && seasonIds.has(r.seasonId)),
    ),
    watchlist: lib.watchlist.filter((w) => !sameTitle(ref)(w)),
    favorites: lib.favorites.filter((f) => !sameTitle(ref)(f)),
  };
}

export function toggleFavorite(lib: Library, ref: TitleRef, now: string): Library {
  const exists = lib.favorites.some(sameTitle(ref));
  return {
    ...lib,
    favorites: exists
      ? lib.favorites.filter((f) => !sameTitle(ref)(f))
      : [...lib.favorites, { id: newId(), ...target(ref), addedAt: now }],
  };
}

export type RatingTarget = { movieId: string } | { seasonId: string };

export function setRating(lib: Library, on: RatingTarget, scores: AspectScores): Library {
  for (const a of ASPECTS) {
    const v = scores[a];
    if (v !== null && (v < 0 || v > 5 || !Number.isInteger(v * 2))) {
      throw new Error('Nilai harus 0 sampai 5 dengan kenaikan 0,5.');
    }
  }
  const movieId = 'movieId' in on ? on.movieId : null;
  const seasonId = 'seasonId' in on ? on.seasonId : null;
  const isTarget = (r: { movieId: string | null; seasonId: string | null }) =>
    r.movieId === movieId && r.seasonId === seasonId;
  const existing = lib.ratings.find(isTarget);
  const rest = lib.ratings.filter((r) => !isTarget(r));
  if (ASPECTS.every((a) => scores[a] === null)) return { ...lib, ratings: rest };
  return { ...lib, ratings: [...rest, { ...scores, id: existing?.id ?? newId(), movieId, seasonId }] };
}

export type ReviewTarget = { movieId: string } | { seriesId: string } | { seasonId: string };

export function setReview(lib: Library, on: ReviewTarget, text: ReviewText): Library {
  const movieId = 'movieId' in on ? on.movieId : null;
  const seriesId = 'seriesId' in on ? on.seriesId : null;
  const seasonId = 'seasonId' in on ? on.seasonId : null;
  const isTarget = (r: { movieId: string | null; seriesId: string | null; seasonId: string | null }) =>
    r.movieId === movieId && r.seriesId === seriesId && r.seasonId === seasonId;
  const existing = lib.reviews.find(isTarget);
  const rest = lib.reviews.filter((r) => !isTarget(r));
  if (Object.values(text).every((v) => !v.trim())) return { ...lib, reviews: rest };
  return { ...lib, reviews: [...rest, { ...text, id: existing?.id ?? newId(), movieId, seriesId, seasonId }] };
}

export function setProfile(lib: Library, profile: Profile): Library {
  return { ...lib, profile };
}
