// Bentuk data mengikuti tabel database di dokumen Phase 1.
// Nanti di Phase 3 data yang sama diambil dari Supabase.

export type SeriesStatus = 'plan_to_watch' | 'watching' | 'completed' | 'on_hold' | 'dropped';

export interface Movie {
  id: string;
  tmdbId: number;
  title: string;
  originalTitle: string;
  synopsis: string;
  releaseDate: string;
  genres: string[];
  runtime: number;
  posterPath: string | null; // path gambar TMDB
  backdropPath: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Series {
  id: string;
  tmdbId: number;
  title: string;
  originalTitle: string;
  synopsis: string;
  firstAirDate: string;
  genres: string[];
  status: SeriesStatus;
  posterPath: string | null;
  backdropPath: string | null;
  lastSyncedAt: string | null; // sinkronisasi TMDB terakhir
  createdAt: string;
  updatedAt: string;
}

export interface Season {
  id: string;
  seriesId: string;
  tmdbId: number;
  seasonNumber: number; // 0 = episode spesial
  name: string;
  removedAt: string | null;
}

export interface Episode {
  id: string;
  seasonId: string;
  tmdbId: number;
  episodeNumber: number;
  title: string;
  airDate: string | null; // null = tanggal tayang tidak diketahui
  runtime: number;
  removedAt: string | null;
}

export interface WatchEntry {
  id: string;
  movieId: string | null;
  episodeId: string | null;
  watchedOn: string; // YYYY-MM-DD
}

export const ASPECTS = ['story', 'acting', 'visual', 'sound', 'enjoyment'] as const;
export type Aspect = (typeof ASPECTS)[number];
export type AspectScores = Record<Aspect, number | null>;

export interface Rating extends AspectScores {
  id: string;
  movieId: string | null;
  seasonId: string | null;
}

export interface ReviewText {
  thoughts: string;
  liked: string;
  disliked: string;
  moments: string;
}

export interface Review extends ReviewText {
  id: string;
  movieId: string | null;
  seriesId: string | null;
  seasonId: string | null;
}

export interface ListEntry {
  id: string;
  movieId: string | null;
  seriesId: string | null;
  addedAt: string;
}

export interface Profile {
  displayName: string;
  accentColor: string;
  timezone: string;
}

export interface Library {
  profile: Profile;
  movies: Movie[];
  series: Series[];
  seasons: Season[];
  episodes: Episode[];
  watchHistory: WatchEntry[];
  ratings: Rating[];
  reviews: Review[];
  watchlist: ListEntry[];
  favorites: ListEntry[];
}

export type TitleRef = { kind: 'movie' | 'series'; id: string };
