// Sumber data aplikasi. Perubahan langsung tampil di layar, lalu disimpan berurutan.
// Jika penyimpanan gagal, layar dikembalikan ke isi database.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { todayIn } from '../../lib/dates';
import type { Backend } from './backend';
import type { Library } from './types';

export interface Toast { message: string; error: boolean; key: number }

interface Store {
  lib: Library;
  today: string;
  /** Menjalankan satu aksi. Mengembalikan false jika ditolak aturan. */
  run: (action: (lib: Library, today: string, now: string) => Library, success?: string, replace?: boolean) => boolean;
  reset: (() => void) | null;
  demo: boolean;
  email: string | null;
  saving: boolean;
  toast: Toast | null;
}

const Context = createContext<Store | null>(null);

export function useLibrary(): Store {
  const store = useContext(Context);
  if (!store) throw new Error('useLibrary harus dipakai di dalam LibraryProvider');
  return store;
}

export function LibraryProvider({ backend, email = null, children, loading, failed }: {
  backend: Backend;
  email?: string | null;
  children: ReactNode;
  loading: ReactNode;
  failed: (message: string, retry: () => void, reset: (() => void) | null) => ReactNode;
}) {
  const client = useQueryClient();
  const key = ['library', backend.id];
  const query = useQuery({ queryKey: key, queryFn: backend.load, staleTime: Infinity, retry: false, refetchOnWindowFocus: false });
  const [toast, setToast] = useState<Toast | null>(null);
  const [pending, setPending] = useState(0);
  const queue = useRef(Promise.resolve());
  const generation = useRef(0); // naik setiap kali ada simpan yang gagal

  const notify = useCallback((message: string, error = false) => setToast({ message, error, key: Date.now() }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.error ? 7000 : 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!pending) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [pending]);

  const accent = query.data?.profile.accentColor;
  useEffect(() => {
    if (accent && /^#[0-9a-f]{6}$/i.test(accent)) document.documentElement.style.setProperty('--color-accent', accent);
  }, [accent]);

  const reset = backend.reset
    ? () => {
        client.setQueryData(key, backend.reset!());
        client.invalidateQueries({ queryKey: key });
        notify('Data contoh dikembalikan.');
      }
    : null;

  if (query.isError) return <>{failed(query.error.message, () => void query.refetch(), reset)}</>;
  if (!query.data) return <>{loading}</>;

  const today = todayIn(query.data.profile.timezone);
  const run: Store['run'] = (action, success, replace = false) => {
    const prev = client.getQueryData<Library>(key)!;
    let next: Library;
    try {
      next = action(prev, today, new Date().toISOString());
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Aksi gagal.', true);
      return false;
    }
    client.setQueryData(key, next);
    if (success) notify(success);
    const mine = generation.current;
    setPending((n) => n + 1);
    queue.current = queue.current.then(async () => {
      try {
        if (mine === generation.current) await backend.save(prev, next, replace);
      } catch (error) {
        generation.current += 1;
        notify(`Tidak tersimpan: ${error instanceof Error ? error.message : 'koneksi bermasalah.'}`, true);
        if (backend.id !== 'demo') await client.refetchQueries({ queryKey: key });
      } finally {
        setPending((n) => n - 1);
      }
    });
    return true;
  };

  return (
    <Context.Provider value={{ lib: query.data, today, run, reset, demo: backend.id === 'demo', email, saving: pending > 0, toast }}>
      {children}
    </Context.Provider>
  );
}
