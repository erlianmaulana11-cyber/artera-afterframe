import { useState } from 'react';
import { POSTER_GRID, TitleCard } from '../components/TitleCard';
import { Empty, PageHeader, Segmented } from '../components/ui';
import { toggleFavorite } from '../features/library/actions';
import { useLibrary } from '../features/library/store';
import type { TitleRef } from '../features/library/types';

export default function Favorites() {
  const { lib, run } = useLibrary();
  const [type, setType] = useState<'all' | 'movie' | 'series'>('all');
  const shown = lib.favorites
    .map((f): TitleRef => (f.movieId ? { kind: 'movie', id: f.movieId } : { kind: 'series', id: f.seriesId! }))
    .filter((r) => type === 'all' || r.kind === type);
  return (
    <>
      <PageHeader title="Favorites" note="Cerita yang paling ingin diingat." />
      <div className="mb-6"><Segmented label="Jenis" value={type} onChange={setType} options={[['all', 'Semua'], ['movie', 'Film'], ['series', 'Series']]} /></div>
      {shown.length === 0 ? (
        <Empty title="Belum ada favorit">Tekan “Jadikan favorit” di halaman detail.</Empty>
      ) : (
        <div className={POSTER_GRID}>
          {shown.map((ref) => (
            <div key={ref.id}>
              <TitleCard title={ref} />
              <button type="button" className="mt-2 min-h-9 text-xs text-muted hover:text-danger"
                onClick={() => run((l, _t, now) => toggleFavorite(l, ref, now), 'Dihapus dari favorit.')}>Hapus dari favorit</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
