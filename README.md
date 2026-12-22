# ARTERA AFTERFRAME

Every Story Leaves Something Behind. Arsip film dan TV series pribadi.

**Status: Phase 2 (frontend dengan data contoh).** Belum ada Supabase, login sungguhan, atau TMDB.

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
| `npm test` | Menjalankan tes aturan rating, progress, Watchlist, dan cadangan |
| `npm run build` | Memeriksa tipe TypeScript lalu membuat versi produksi di `dist/` |
| `npm run preview` | Mencoba hasil build |

Belum perlu membuat `.env.local`; baru dipakai mulai Phase 3.

## File penting

| File | Fungsinya |
| --- | --- |
| `src/main.tsx` | Titik awal aplikasi |
| `src/App.tsx` | Daftar rute halaman |
| `src/index.css` | Warna brand, font, dan gaya dasar |
| `src/features/library/types.ts` | Bentuk data, mengikuti tabel database |
| `src/features/library/rules.ts` | Hitungan: overall, progress, overall series |
| `src/features/library/actions.ts` | Semua perubahan data beserta aturannya |
| `src/features/library/store.tsx` | Sumber data. Phase 3 mengganti `load` dan `write` dengan Supabase |
| `src/features/library/backup.ts` | Export dan import |
| `src/features/library/catalog.ts` | Katalog contoh (judul fiktif), pengganti TMDB |
| `src/features/library/seed.ts` | Isi arsip contoh |
| `src/features/rating/` | Form lima aspek, bintang, radar chart |
| `src/features/series/` | Daftar season, ceklis episode, status |
| `src/components/` | Layout, poster, kartu judul, dialog |
| `src/pages/` | Satu file untuk satu halaman |

Cara membaca alurnya: tombol di halaman memanggil `run(...)` dari `store.tsx`, yang menjalankan satu fungsi di `actions.ts`, lalu layar digambar ulang.

## Yang masih contoh

- Data disimpan di `localStorage` browser, bukan database. Ganti browser berarti data berbeda.
- Poster digambar dengan SVG dan semua judul fiktif.
- Halaman login hanya tampilan.
- Sinkronisasi TMDB dan pencocokan episode pengganti dibuat di Phase 4.
