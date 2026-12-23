import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** null = belum dikonfigurasi, aplikasi berjalan dalam mode contoh. */
export const supabase = url && key ? createClient(url, key) : null;
