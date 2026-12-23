import { Heart, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { toggleFavorite } from '../features/library/actions';
import { useLibrary } from '../features/library/store';
import type { TitleRef } from '../features/library/types';
import { Score } from '../features/rating/display';
import { Backdrop, Poster } from './Poster';
import { useTitle } from './TitleCard';
import { Button } from './ui';

export function DetailHeader({ title, facts, children, onDelete }: {
  title: TitleRef; facts: [string, string][]; children?: ReactNode; onDelete: () => void;
}) {
  const { run } = useLibrary();
  const { item, overall, favorite } = useTitle(title);
  return (
    <header>
      <div className="relative -mx-4 -mt-6 h-40 overflow-hidden sm:mx-0 sm:mt-0 sm:h-64 sm:rounded-lg">
        <Backdrop seed={item.tmdbId} path={item.backdropPath} />
        <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
      </div>
      <div className="relative -mt-16 flex flex-col gap-6 sm:flex-row sm:px-6">
        <div className="w-32 shrink-0 sm:w-48"><Poster title={item.title} seed={item.tmdbId} path={item.posterPath} className="border border-line" /></div>
        <div className="min-w-0 flex-1 sm:pt-20">
          <h1 className="display break-words text-3xl sm:text-4xl">{item.title}</h1>
          {item.originalTitle !== item.title && <p className="mt-1 text-sm text-muted">Judul asli: {item.originalTitle}</p>}
          <p className="mt-3 text-lg"><Score value={overall} /></p>
          <p className="mt-4 max-w-2xl font-serif text-lg leading-relaxed">{item.synopsis}</p>
          <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            {facts.map(([label, value]) => (
              <div key={label}><dt className="text-muted">{label}</dt><dd className="mt-0.5">{value}</dd></div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {children}
            <Button aria-pressed={favorite} onClick={() => run((l, _t, now) => toggleFavorite(l, title, now), favorite ? 'Dihapus dari favorit.' : 'Ditambahkan ke favorit.')}>
              <Heart size={16} className={favorite ? 'fill-accent text-accent' : ''} />{favorite ? 'Favorit' : 'Jadikan favorit'}
            </Button>
            <Button variant="danger" onClick={onDelete}><Trash2 size={16} />Hapus</Button>
          </div>
        </div>
      </div>
    </header>
  );
}
