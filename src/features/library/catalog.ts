// Katalog mode contoh. Semua judul fiktif; dengan Supabase, pencarian memakai TMDB.
import type { CatalogMovie, CatalogSeries } from './actions';

const movie = (
  tmdbId: number, title: string, releaseDate: string, runtime: number, genres: string[], synopsis: string,
  originalTitle = title,
): CatalogMovie => ({ tmdbId, title, originalTitle, releaseDate, runtime, genres, synopsis });

export const MOVIES: CatalogMovie[] = [
  movie(101, 'The Last Projectionist', '2024-03-08', 118, ['Drama'], 'Seorang operator proyektor menjaga bioskop terakhir di kotanya sampai gulungan film penghabisan.'),
  movie(102, 'Hujan di Stasiun Terakhir', '2023-11-17', 104, ['Drama', 'Romance'], 'Dua orang asing tertahan semalaman di stasiun yang akan ditutup.', 'Rain at the Last Station'),
  movie(103, 'Salt and Signal', '2022-06-03', 131, ['Thriller', 'Mystery'], 'Penjaga mercusuar menerima siaran radio dari kapal yang tenggelam tiga puluh tahun lalu.'),
  movie(104, 'Paper Moons', '2021-09-10', 97, ['Animation', 'Family'], 'Seorang anak melipat bulan-bulan kertas untuk menerangi desa yang kehilangan malamnya.'),
  movie(105, 'Glass Orchard', '2025-02-14', 122, ['Science Fiction', 'Drama'], 'Di kebun kaca, ilmuwan menanam ingatan orang yang sudah tiada.'),
  movie(106, 'Senja di Jalan Braga', '2020-08-21', 111, ['Drama', 'History'], 'Tiga dekade persahabatan dilihat dari satu meja kedai kopi.'),
  movie(107, 'Night Ferry', '2019-04-26', 92, ['Crime', 'Thriller'], 'Penyeberangan terakhir membawa satu penumpang lebih banyak dari daftar.'),
  movie(108, 'A Quiet Inventory', '2025-10-03', 109, ['Drama'], 'Perempuan mengemas rumah ibunya, satu benda dan satu cerita setiap hari.'),
  movie(109, 'The Cartographer’s Daughter', '2023-05-19', 137, ['Adventure', 'Drama'], 'Peta yang belum selesai membawa seorang putri ke pulau yang tidak pernah tercatat.'),
  movie(110, 'Orbit Kecil', '2024-12-06', 101, ['Science Fiction', 'Family'], 'Teknisi satelit dan anaknya berbicara lewat jeda sinyal yang makin panjang.'),
  movie(111, 'Red Room Choir', '2018-10-12', 115, ['Horror', 'Music'], 'Paduan suara berlatih di ruangan yang ikut bernyanyi.'),
  movie(112, 'Summer Without Clocks', '2022-07-22', 99, ['Comedy', 'Drama'], 'Sebuah desa sepakat hidup tanpa jam selama satu musim.'),
  movie(113, 'Kereta Pukul Empat', '2026-05-15', 108, ['Mystery', 'Drama'], 'Kursi nomor 14 selalu dipesan oleh orang yang tidak pernah naik.'),
  movie(114, 'Low Tide Letters', '2017-01-27', 95, ['Romance'], 'Surat-surat dalam botol mempertemukan dua pantai.'),
  movie(115, 'Monochrome Harbor', '2026-09-04', 126, ['Crime', 'Drama'], 'Seorang fotografer pelabuhan menemukan wajah yang sama di foto berusia empat puluh tahun.'),
];

type Ep = [title: string, airDate: string | null];

/** Tanggal mingguan mulai dari `start`. */
function weekly(start: string, titles: string[]): Ep[] {
  return titles.map((t, i) => {
    const d = new Date(`${start}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i * 7);
    return [t, d.toISOString().slice(0, 10)];
  });
}

function show(
  tmdbId: number, title: string, firstAirDate: string, genres: string[], synopsis: string,
  seasons: [number, Ep[]][], runtime = 48,
): CatalogSeries {
  return {
    tmdbId, title, originalTitle: title, firstAirDate, genres, synopsis,
    seasons: seasons.map(([seasonNumber, eps]) => ({
      seasonNumber,
      name: seasonNumber === 0 ? 'Spesial' : `Season ${seasonNumber}`,
      episodes: eps.map(([epTitle, airDate], i) => ({ episodeNumber: i + 1, title: epTitle, airDate, runtime })),
    })),
  };
}

export const SERIES: CatalogSeries[] = [
  show(201, 'The Tidewater Files', '2024-01-12', ['Crime', 'Mystery'],
    'Arsiparis kota pelabuhan membuka kembali kasus yang hilang dari catatan resmi.',
    [
      [1, weekly('2024-01-12', ['Low Water', 'The Harbor Ledger', 'Witness in Blue', 'Undertow', 'Sealed Box', 'High Tide'])],
      [2, weekly('2025-03-07', ['Salvage', 'The Second Ledger', 'Fog Line', 'Drift', 'Anchor', 'Breakwater'])],
      [0, [['Catatan di Balik Layar', '2024-03-01']]],
    ]),
  show(202, 'Rumah Nomor Tujuh', '2025-08-01', ['Drama', 'Family'],
    'Empat saudara kembali ke rumah lama dan menemukan aturan peninggalan ayah mereka.',
    [[1, weekly('2025-08-01', ['Kunci', 'Meja Makan', 'Kamar Belakang', 'Surat', 'Sumur', 'Pulang'])]], 52),
  show(203, 'Northern Static', '2026-11-13', ['Science Fiction', 'Thriller'],
    'Stasiun penyiaran di kutub mulai menerima acara dari tahun depan.',
    [[1, weekly('2026-11-13', ['Carrier Wave', 'Dead Air', 'Rebroadcast', 'White Noise', 'Feedback', 'Sign-off', 'Test Pattern', 'Tomorrow’s News'])]]),
  show(204, 'Small Hours Kitchen', '2023-04-02', ['Comedy'],
    'Dapur yang hanya buka setelah tengah malam dan para pelanggan tetapnya.',
    [[1, [...weekly('2023-04-02', ['Kaldu', 'Nasi Goreng Jam Dua', 'Resep Hilang', 'Piring Retak']), ['Menu Rahasia', null]]]], 28),
  show(205, 'Cahaya Timur', '2022-02-18', ['Drama', 'History'],
    'Studio film kecil di Surabaya bertahan melewati tiga zaman.',
    [[1, weekly('2022-02-18', ['Klise', 'Layar Tancap', 'Sensor', 'Gulungan Ketiga', 'Premiere'])]], 55),
  show(206, 'The Orrery', '2026-02-06', ['Fantasy', 'Adventure'],
    'Model tata surya tua ternyata menggerakkan musim di dunia nyata.',
    [[1, weekly('2026-02-06', ['Brass', 'First Eclipse', 'Retrograde', 'The Keeper', 'Apogee'])]], 45),
];
