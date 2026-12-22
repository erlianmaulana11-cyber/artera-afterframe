// Sumber data aplikasi. Sekarang: data contoh yang disimpan di localStorage browser.
// Phase 3 cukup mengganti isi load/save dengan panggilan Supabase.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { todayIn } from '../../lib/dates';
import { parseBackup, toJson } from './backup';
import { createSeed } from './seed';
import type { Library } from './types';

const KEY = 'afterframe:library';
const QUERY = ['library'];

function readStored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // penyimpanan diblokir: aplikasi tetap jalan, tanpa menyimpan
  }
}

function write(lib: Library): boolean {
  try {
    localStorage.setItem(KEY, toJson(lib, new Date().toISOString()));
    return true;
  } catch {
    return false;
  }
}

async function load(): Promise<Library> {
  await new Promise((done) => setTimeout(done, 250)); // meniru jeda jaringan agar tampilan loading terlihat
  const stored = readStored();
  return stored ? parseBackup(stored) : createSeed(todayIn('Asia/Jakarta'));
}

export interface Toast { message: string; error: boolean; key: number }

interface Store {
  lib: Library;
  today: string;
  /** Menjalankan satu aksi. Mengembalikan false jika ditolak aturan. */
  run: (action: (lib: Library, today: string, now: string) => Library, success?: string) => boolean;
  reset: () => void;
  toast: Toast | null;
}

const Context = createContext<Store | null>(null);

export function useLibrary(): Store {
  const store = useContext(Context);
  if (!store) throw new Error('useLibrary harus dipakai di dalam LibraryProvider');
  return store;
}

export function LibraryProvider({ children, loading, failed }: {
  children: ReactNode;
  loading: ReactNode;
  failed: (message: string, reset: () => void) => ReactNode;
}) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: QUERY, queryFn: load, staleTime: Infinity, retry: false });
  const [toast, setToast] = useState<Toast | null>(null);

  const notify = useCallback((message: string, error = false) => setToast({ message, error, key: Date.now() }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const accent = query.data?.profile.accentColor;
  useEffect(() => {
    if (accent && /^#[0-9a-f]{6}$/i.test(accent)) document.documentElement.style.setProperty('--color-accent', accent);
  }, [accent]);

  const reset = useCallback(() => {
    const fresh = createSeed(todayIn('Asia/Jakarta'));
    write(fresh);
    client.setQueryData(QUERY, fresh);
    client.resetQueries({ queryKey: QUERY });
    notify('Data contoh dikembalikan.');
  }, [client, notify]);

  if (query.isError) return <>{failed(query.error.message, reset)}</>;
  if (!query.data) return <>{loading}</>;

  const today = todayIn(query.data.profile.timezone);
  const run: Store['run'] = (action, success) => {
    try {
      const next = action(client.getQueryData<Library>(QUERY)!, today, new Date().toISOString());
      client.setQueryData(QUERY, next);
      if (!write(next)) notify('Perubahan tersimpan sementara; browser memblokir penyimpanan.', true);
      else if (success) notify(success);
      return true;
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Aksi gagal.', true);
      return false;
    }
  };

  return <Context.Provider value={{ lib: query.data, today, run, reset, toast }}>{children}</Context.Provider>;
}
