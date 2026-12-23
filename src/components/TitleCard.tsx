import { Link } from 'react-router-dom';
import { AspectMark, Score } from '../features/rating/display';
import { average, isFavorite, titleOverall } from '../features/library/rules';
import { useLibrary } from '../features/library/store';
import { ASPECTS, type AspectScores, type TitleRef } from '../features/library/types';
import { Poster } from './Poster';

export function useTitle(ref: TitleRef) {
  const { lib } = useLibrary();
  const item = (ref.kind === 'movie' ? lib.movies : lib.series).find((t) => t.id === ref.id)!;
  // Sidik rating series = rata-rata tiap aspek dari season utama.
  const rows = ref.kind === 'movie'
    ? lib.ratings.filter((r) => r.movieId === ref.id)
    : lib.ratings.filter((r) => lib.seasons.some((s) => s.id === r.seasonId && s.seriesId === ref.id && s.seasonNumber > 0));
  const marks = Object.fromEntries(ASPECTS.map((a) => [a, average(rows.map((r) => r[a]))])) as AspectScores;
  return {
    item,
    marks,
    overall: titleOverall(lib, ref),
    favorite: isFavorite(lib, ref),
    href: `/${ref.kind === 'movie' ? 'movies' : 'series'}/${ref.id}`,
  };
}

export function TitleCard({ title, footer }: { title: TitleRef; footer?: React.ReactNode }) {
  const { item, marks, overall, href } = useTitle(title);
  return (
    <article className="min-w-0">
      <Link to={href} className="group block">
        <Poster title={item.title} seed={item.tmdbId} path={item.posterPath} className="transition group-hover:brightness-110" />
        <h3 className="mt-2 truncate text-sm font-medium group-hover:text-accent">{item.title}</h3>
      </Link>
      <div className="mt-1 flex items-center justify-between gap-2 text-xs">
        {overall !== null ? <Score value={overall} /> : <span className="text-muted">Belum ada overall</span>}
        <AspectMark scores={marks} />
      </div>
      {footer && <div className="mt-2 text-xs text-muted">{footer}</div>}
    </article>
  );
}

export const POSTER_GRID = 'grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5';

/** Deretan poster yang bisa digeser ke samping. */
export function PosterRail({ titles }: { titles: TitleRef[] }) {
  return (
    <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
      {titles.map((t) => (
        <div key={t.id} className="w-32 shrink-0 sm:w-40"><TitleCard title={t} /></div>
      ))}
    </div>
  );
}
