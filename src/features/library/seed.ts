// Data contoh dibuat lewat aksi yang sama dengan yang dipakai aplikasi,
// jadi tidak mungkin melanggar aturan.
import * as act from './actions';
import { MOVIES, SERIES } from './catalog';
import { episodesOf } from './rules';
import type { AspectScores, Library, ReviewText, SeriesStatus } from './types';

const EMPTY: Library = {
  profile: { displayName: 'Arteri', accentColor: '#A78BFA', timezone: 'Asia/Jakarta' },
  movies: [], series: [], seasons: [], episodes: [], watchHistory: [],
  ratings: [], reviews: [], watchlist: [], favorites: [],
};

const scores = (story: number | null, acting: number | null, visual: number | null, sound: number | null, enjoyment: number | null): AspectScores =>
  ({ story, acting, visual, sound, enjoyment });

const text = (t: Partial<ReviewText>): ReviewText => ({ thoughts: '', liked: '', disliked: '', moments: '', ...t });

export function createSeed(today: string): Library {
  let lib = EMPTY;
  const daysAgo = (n: number) => {
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - n);
    return d.toISOString().slice(0, 10);
  };
  const stamp = (n: number) => `${daysAgo(n)}T12:00:00.000Z`;

  const film = (tmdbId: number, ago: number, s?: AspectScores, review?: Partial<ReviewText>, favorite = false) => {
    lib = act.addMovie(lib, MOVIES.find((m) => m.tmdbId === tmdbId)!, daysAgo(ago), stamp(ago));
    const id = lib.movies.at(-1)!.id;
    if (s) lib = act.setRating(lib, { movieId: id }, s);
    if (review) lib = act.setReview(lib, { movieId: id }, text(review));
    if (favorite) lib = act.toggleFavorite(lib, { kind: 'movie', id }, stamp(ago));
  };

  film(101, 3, scores(4.5, 4.5, 5, 4.5, 5), {
    thoughts: 'Film tentang merawat sesuatu yang orang lain sudah anggap selesai.',
    moments: 'Cahaya proyektor yang tetap menyala di ruangan kosong.',
  }, true);
  film(103, 12, scores(4, 3.5, 4.5, 5, 4), { liked: 'Desain suara radionya.', disliked: 'Babak ketiga terlalu cepat.' });
  film(102, 26, scores(4, 4.5, 4, 3.5, 4.5), { moments: 'Pengumuman kereta terakhir.' }, true);
  film(105, 41, scores(3.5, 4, 4.5, 4, 3.5));
  film(106, 55, scores(4.5, 4, 3.5, 4, 4));
  film(107, 78, scores(3, 3, 3.5, 3, 2.5));
  film(110, 95, scores(4, null, 4.5, null, 4));
  film(104, 130, scores(4, 3.5, 5, 4.5, 4.5), undefined, true);
  film(111, 190, scores(2.5, 3, 4, 4.5, 3));
  film(112, 250, scores(3.5, 4, 3.5, 3, 4));
  film(109, 330);
  film(114, 420, scores(3, 3.5, 3, 3, 3.5));

  for (const [tmdbId, ago] of [[108, 2], [113, 9], [115, 20]]) {
    lib = act.addMovie(lib, MOVIES.find((m) => m.tmdbId === tmdbId)!, null, stamp(ago));
  }

  const series = (tmdbId: number, status: SeriesStatus, ago: number) => {
    lib = act.addSeries(lib, SERIES.find((s) => s.tmdbId === tmdbId)!, status, stamp(ago));
    return lib.series.at(-1)!.id;
  };
  /** Tandai `count` episode pertama sebuah season, berjarak `gap` hari, berakhir `ago` hari lalu. */
  const seasonOf = (seriesId: string, n: number) => lib.seasons.find((s) => s.seriesId === seriesId && s.seasonNumber === n)!.id;
  const watch = (seriesId: string, season: number, count: number, ago: number, gap = 1) => {
    const eps = episodesOf(lib, seasonOf(seriesId, season)).slice(0, count);
    eps.forEach((e, i) => {
      lib = act.logEpisodes(lib, [e.id], daysAgo(ago + (eps.length - 1 - i) * gap), today, stamp(ago));
    });
  };

  const tide = series(201, 'watching', 300);
  watch(tide, 1, 6, 200);
  watch(tide, 2, 4, 5, 3);
  watch(tide, 0, 1, 190);
  lib = act.setRating(lib, { seasonId: seasonOf(tide, 1) }, scores(4.5, 4, 4, 4.5, 4.5));
  lib = act.setRating(lib, { seasonId: seasonOf(tide, 2) }, scores(4, null, 4.5, null, null));
  lib = act.setReview(lib, { seriesId: tide }, text({ thoughts: 'Pelan, rapi, dan tiap kasus meninggalkan bekas.' }));
  lib = act.toggleFavorite(lib, { kind: 'series', id: tide }, stamp(200));

  const house = series(202, 'completed', 140);
  watch(house, 1, 6, 60, 4);
  lib = act.setRating(lib, { seasonId: seasonOf(house, 1) }, scores(4, 5, 3.5, 4, 4));
  lib = act.setReview(lib, { seriesId: house }, text({ moments: 'Makan malam di episode dua.' }));

  const north = series(203, 'watching', 30);
  watch(north, 1, 3, 8, 7);

  const kitchen = series(204, 'watching', 400);
  watch(kitchen, 1, 5, 150, 2);
  lib = act.setRating(lib, { seasonId: seasonOf(kitchen, 1) }, scores(3.5, 4, 3, 3.5, 4.5));

  series(205, 'plan_to_watch', 15);
  return lib;
}
