// Sumber judul: TMDB saat memakai Supabase, katalog fiktif di mode contoh.
import type { SearchResult } from '../../../api/tmdb';
import { supabase } from '../../lib/supabase';
import type { CatalogMovie, CatalogSeries } from './actions';
import { MOVIES, SERIES } from './catalog';

export type Kind = 'movie' | 'series';
export type { SearchResult };
export const USES_TMDB = supabase !== null;

async function api<T>(params: Record<string, string>): Promise<T> {
  const token = (await supabase!.auth.getSession()).data.session?.access_token;
  const res = await fetch(`/api/tmdb?${new URLSearchParams(params)}`, { headers: { authorization: `Bearer ${token}` } });
  const body = await res.json().catch(() => null);
  if (!res.ok || body === null) throw new Error(body?.message ?? 'Server TMDB tidak menjawab.');
  return body as T;
}

const sample = (kind: Kind): (CatalogMovie | CatalogSeries)[] => (kind === 'movie' ? MOVIES : SERIES);

export async function searchTitles(kind: Kind, term: string): Promise<SearchResult[]> {
  const q = term.trim();
  if (USES_TMDB) return q ? api<SearchResult[]>({ kind, q }) : [];
  await new Promise((done) => setTimeout(done, 250)); // meniru jeda jaringan
  return sample(kind)
    .filter((t) => `${t.title} ${t.originalTitle}`.toLowerCase().includes(q.toLowerCase()))
    .map((t) => ({
      tmdbId: t.tmdbId, title: t.title, originalTitle: t.originalTitle, synopsis: t.synopsis, posterPath: null,
      date: 'releaseDate' in t ? t.releaseDate : t.firstAirDate,
    }));
}

export async function titleDetails(kind: Kind, tmdbId: number): Promise<CatalogMovie | CatalogSeries> {
  if (USES_TMDB) return api({ kind, id: String(tmdbId) });
  return sample(kind).find((t) => t.tmdbId === tmdbId)!;
}

export function fetchSeries(tmdbId: number): Promise<CatalogSeries> {
  return api({ kind: 'series', id: String(tmdbId) });
}

/** Judul fiktif bawaan tidak boleh disinkronkan: ID-nya bisa milik judul lain di TMDB. */
export const isSample = (s: { tmdbId: number; title: string }) =>
  SERIES.some((x) => x.tmdbId === s.tmdbId && x.title === s.title);
