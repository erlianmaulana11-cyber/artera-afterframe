// Dua sumber data dengan bentuk yang sama: contoh (browser) dan Supabase.
import type { SupabaseClient } from '@supabase/supabase-js';
import { todayIn } from '../../lib/dates';
import { parseBackup, toJson } from './backup';
import { loadCloud, saveCloud } from './cloud';
import { createSeed } from './seed';
import type { Library } from './types';

export interface Backend {
  id: string;
  load: () => Promise<Library>;
  save: (prev: Library, next: Library, replace: boolean) => Promise<void>;
  /** Hanya ada di mode contoh. */
  reset?: () => Library;
}

const KEY = 'afterframe:library';

function write(lib: Library): void {
  try {
    localStorage.setItem(KEY, toJson(lib, new Date().toISOString()));
  } catch {
    throw new Error('Perubahan tersimpan sementara; browser memblokir penyimpanan.');
  }
}

export const demoBackend: Backend = {
  id: 'demo',
  async load() {
    await new Promise((done) => setTimeout(done, 250)); // meniru jeda jaringan
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch {
      // penyimpanan diblokir: aplikasi tetap jalan tanpa menyimpan
    }
    return stored ? parseBackup(stored) : createSeed(todayIn('Asia/Jakarta'));
  },
  async save(_prev, next) {
    write(next);
  },
  reset() {
    const fresh = createSeed(todayIn('Asia/Jakarta'));
    try {
      write(fresh);
    } catch {
      // tidak apa-apa, data contoh tetap dipakai di layar
    }
    return fresh;
  },
};

export const cloudBackend = (client: SupabaseClient, userId: string): Backend => ({
  id: userId,
  load: () => loadCloud(client),
  save: (prev, next, replace) => saveCloud(client, prev, next, replace),
});
