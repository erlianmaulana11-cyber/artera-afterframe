// Menerjemahkan bentuk data aplikasi ke tabel Supabase dan sebaliknya.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Library } from './types';

type Key = Exclude<keyof Library, 'profile'>;
type Row = Record<string, unknown>;

export const TABLES: Record<Key, { table: string; fields: string[] }> = {
  movies: { table: 'movies', fields: ['id', 'tmdbId', 'title', 'originalTitle', 'synopsis', 'releaseDate', 'genres', 'runtime', 'posterPath', 'backdropPath', 'createdAt', 'updatedAt'] },
  series: { table: 'tv_series', fields: ['id', 'tmdbId', 'title', 'originalTitle', 'synopsis', 'firstAirDate', 'genres', 'status', 'posterPath', 'backdropPath', 'lastSyncedAt', 'createdAt', 'updatedAt'] },
  seasons: { table: 'seasons', fields: ['id', 'seriesId', 'tmdbId', 'seasonNumber', 'name', 'removedAt'] },
  episodes: { table: 'episodes', fields: ['id', 'seasonId', 'tmdbId', 'episodeNumber', 'title', 'airDate', 'runtime', 'removedAt'] },
  watchHistory: { table: 'watch_history', fields: ['id', 'movieId', 'episodeId', 'watchedOn'] },
  ratings: { table: 'ratings', fields: ['id', 'movieId', 'seasonId', 'story', 'acting', 'visual', 'sound', 'enjoyment'] },
  reviews: { table: 'reviews', fields: ['id', 'movieId', 'seriesId', 'seasonId', 'thoughts', 'liked', 'disliked', 'moments'] },
  watchlist: { table: 'watchlist', fields: ['id', 'movieId', 'seriesId', 'addedAt'] },
  favorites: { table: 'favorites', fields: ['id', 'movieId', 'seriesId', 'addedAt'] },
};
const KEYS = Object.keys(TABLES) as Key[];

const column = (field: string) =>
  field === 'removedAt' ? 'removed_from_tmdb_at' : field.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

const toRow = (item: object, fields: string[]): Row =>
  Object.fromEntries(fields.map((f) => [column(f), (item as Row)[f]]));

function fromRow(row: Row, fields: string[]): Row {
  return Object.fromEntries(fields.map((f) => {
    let value = row[column(f)];
    if ((f === 'releaseDate' || f === 'firstAirDate') && value === null) value = '';
    if (['createdAt', 'updatedAt', 'addedAt', 'lastSyncedAt'].includes(f) && value !== null) value = new Date(value as string).toISOString();
    return [f, value];
  }));
}

/** Hanya baris yang berubah yang dikirim ke database. */
export function diff(prev: Library, next: Library, replace = false) {
  const upserts: Record<string, Row[]> = {};
  const deletes: Record<string, string[]> = {};
  for (const key of KEYS) {
    const { table, fields } = TABLES[key];
    const before = new Map(replace ? [] : prev[key].map((i) => [i.id, JSON.stringify(toRow(i, fields))]));
    const ids = new Set(next[key].map((i) => i.id));
    const changed = next[key].map((i) => toRow(i, fields)).filter((row) => before.get(row.id as string) !== JSON.stringify(row));
    // Database menolak tanggal kosong, jadi dikirim sebagai null.
    for (const row of changed) for (const c of ['release_date', 'first_air_date']) if (row[c] === '') row[c] = null;
    if (changed.length) upserts[table] = changed;
    const removed = [...before.keys()].filter((id) => !ids.has(id));
    if (removed.length) deletes[table] = removed;
  }
  if (replace || JSON.stringify(prev.profile) !== JSON.stringify(next.profile)) {
    upserts.profiles = [toRow(next.profile, ['displayName', 'accentColor', 'timezone'])];
  }
  return { p_upserts: upserts, p_deletes: deletes, p_replace: replace };
}

const PAGE = 1000; // batas baris per permintaan di Supabase

async function readAll(client: SupabaseClient, table: string): Promise<Row[]> {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await client.from(table).select('*').order('id').range(from, from + PAGE - 1);
    if (error) throw new Error(`Gagal memuat ${table}: ${error.message}`);
    rows.push(...(data as Row[]));
    if (data.length < PAGE) return rows;
  }
}

export async function loadCloud(client: SupabaseClient): Promise<Library> {
  const [profiles, ...lists] = await Promise.all([
    readAll(client, 'profiles'),
    ...KEYS.map((key) => readAll(client, TABLES[key].table)),
  ]);
  if (!profiles[0]) throw new Error('Profil belum ada. Jalankan migration lalu login ulang.');
  const library = { profile: fromRow(profiles[0], ['displayName', 'accentColor', 'timezone']) } as unknown as Library;
  KEYS.forEach((key, i) => {
    (library as unknown as Record<string, unknown>)[key] = lists[i].map((row) => fromRow(row, TABLES[key].fields));
  });
  return library;
}

export async function saveCloud(client: SupabaseClient, prev: Library, next: Library, replace: boolean): Promise<void> {
  const { error } = await client.rpc('apply_changes', diff(prev, next, replace));
  if (error) throw new Error(error.message);
}
