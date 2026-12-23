# ARTERA AFTERFRAME

Every Story Leaves Something Behind. Arsip film dan TV series pribadi.

**Status: Phase 3 (login dan database Supabase).** Data TMDB menyusul di Phase 4.

## Menjalankan di komputer

Perlu [Node.js](https://nodejs.org) versi LTS (minimal 22.12) dan Git.

```bash
node -v                # pastikan Node.js sudah terpasang
git clone https://github.com/erlianmaulana11-cyber/artera-afterframe.git
cd artera-afterframe   # kalau memakai file zip, cukup ekstrak lalu masuk ke foldernya
npm install            # pasang semua dependency (sekali saja)
npm run dev            # buka alamat yang muncul, biasanya http://localhost:5173
```

Perintah lain:

| Perintah | Fungsi |
| --- | --- |
| `npm test` | Menjalankan tes aturan aplikasi dan aturan database (Postgres lokal, tidak menyentuh Supabase) |
| `npm run build` | Memeriksa tipe TypeScript lalu membuat versi produksi di `dist/` |
| `npm run preview` | Mencoba hasil build |

Tanpa `.env.local`, aplikasi berjalan dalam mode contoh (data di browser saja).

## Memakai database Supabase

1. Di dashboard Supabase, buka proyek `artera-afterframe`.
2. **Authentication → Users → Add user → Create new user.** Isi email dan password Anda, centang *Auto Confirm User*. Cukup satu akun.
3. **Authentication → Sign In / Providers**, matikan **Allow new users to sign up**, lalu simpan.
4. Salin `.env.example` menjadi `.env.local`, lalu isi:

   ```
   VITE_SUPABASE_URL=https://aitgiobphmtywtxawkii.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

   Keduanya ada di tombol **Connect** atau **Project Settings → API Keys**. Pakai *publishable key*, jangan pernah *secret* atau *service_role* key.
5. Jalankan ulang `npm run dev`, lalu login.

Proyek gratis Supabase bisa dijeda jika lama tidak dipakai; aktifkan lagi dari dashboard.

### Membuat ulang database

Jalankan isi `supabase/migrations/` berurutan di **SQL Editor** proyek baru.

## File penting

| File | Fungsinya |
| --- | --- |
| `src/main.tsx` | Titik awal aplikasi |
| `src/App.tsx` | Daftar rute halaman |
| `src/index.css` | Warna brand, font, dan gaya dasar |
| `src/features/library/types.ts` | Bentuk data, mengikuti tabel database |
| `src/features/library/rules.ts` | Hitungan: overall, progress, overall series |
| `src/features/library/actions.ts` | Semua perubahan data beserta aturannya |
| `src/features/library/store.tsx` | Sumber data: tampil langsung, lalu disimpan berurutan |
| `src/features/library/backend.ts` | Memilih penyimpanan: browser (contoh) atau Supabase |
| `src/features/library/cloud.ts` | Membaca tabel dan mengirim hanya baris yang berubah |
| `src/features/auth/` | Login, logout, ganti password |
| `src/lib/supabase.ts` | Koneksi Supabase |
| `supabase/migrations/` | Tabel, aturan data, dan Row Level Security |
| `src/features/library/backup.ts` | Export dan import |
| `src/features/library/catalog.ts` | Katalog contoh (judul fiktif), pengganti TMDB |
| `src/features/library/seed.ts` | Isi arsip contoh |
| `src/features/rating/` | Form lima aspek, bintang, radar chart |
| `src/features/series/` | Daftar season, ceklis episode, status |
| `src/components/` | Layout, poster, kartu judul, dialog |
| `src/pages/` | Satu file untuk satu halaman |

Cara membaca alurnya: tombol di halaman memanggil `run(...)` dari `store.tsx`, yang menjalankan satu fungsi di `actions.ts`, lalu layar digambar ulang.

## Keamanan

- Setiap tabel memakai Row Level Security: akun hanya bisa membaca dan menulis barisnya sendiri.
- Aturan penting (Watchlist, riwayat tontonan, rating) juga dijaga oleh database.
- Perhitungan overall series dan progress dilakukan di aplikasi (`rules.ts`); view `series_progress` dan `series_ratings` dari rancangan Phase 1 tidak dibuat.

## Yang masih contoh

- Katalog judul masih fiktif dan posternya digambar dengan SVG.
- Pencarian, sinkronisasi TMDB, dan pencocokan episode pengganti dibuat di Phase 4.
- Cadangan JSON dari versi Phase 2 tidak bisa diimpor ke database (format ID berbeda).
