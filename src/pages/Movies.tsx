import { LayoutGrid, List, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Poster } from '../components/Poster';
import { POSTER_GRID, TitleCard, useTitle } from '../components/TitleCard';
import { Button, Empty, PageHeader, Segmented } from '../components/ui';
import { AddTitleDialog } from '../features/library/AddTitleDialog';
import { AspectMark, Score } from '../features/rating/display';
import { lastWatchedOn, movieOverall } from '../features/library/rules';
import { useLibrary } from '../features/library/store';
import { formatDate } from '../lib/dates';

function Row({ id }: { id: string }) {
  const { lib } = useLibrary();
  const { item, overall, marks, href } = useTitle({ kind: 'movie', id });
  return (
    <li>
      <Link to={href} className="flex items-center gap-4 py-3 hover:bg-panel">
        <div className="w-12 shrink-0"><Poster title={item.title} seed={item.tmdbId} path={item.posterPath} /></div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{item.title}</p>
          <p className="truncate text-xs text-muted">Ditonton {formatDate(lastWatchedOn(lib, { kind: 'movie', id })!)}</p>
        </div>
        <div className="hidden sm:block"><AspectMark scores={marks} /></div>
        <div className="shrink-0 text-right text-sm">{overall === null ? <span className="text-muted">Belum lengkap</span> : <Score value={overall} />}</div>
      </Link>
    </li>
  );
}

export default function Movies() {
  const { lib } = useLibrary();
  // Filter disimpan di alamat halaman, jadi tidak hilang saat kembali dari detail.
  const [params, setParams] = useSearchParams();
  const [adding, setAdding] = useState(false);
  const search = params.get('q') ?? '';
  const genre = params.get('genre') ?? '';
  const sort = params.get('sort') ?? 'watched';
  const view = params.get('view') === 'list' ? 'list' : 'grid';
  const set = (key: string, value: string) => {
    setParams((p) => { if (value) p.set(key, value); else p.delete(key); return p; }, { replace: true });
  };

  const watched = lib.movies.filter((m) => lib.watchHistory.some((w) => w.movieId === m.id));
  const genres = [...new Set(watched.flatMap((m) => m.genres))].sort();
  const lastDate = (id: string) => lastWatchedOn(lib, { kind: 'movie', id })!;
  const shown = watched
    .filter((m) => `${m.title} ${m.originalTitle}`.toLowerCase().includes(search.toLowerCase()))
    .filter((m) => !genre || m.genres.includes(genre))
    .sort((a, b) => {
      if (sort === 'rating') return (movieOverall(lib, b.id) ?? -1) - (movieOverall(lib, a.id) ?? -1);
      if (sort === 'release') return b.releaseDate.localeCompare(a.releaseDate);
      return lastDate(b.id).localeCompare(lastDate(a.id));
    });

  return (
    <>
      <PageHeader title="Movies" note={`${watched.length} film di arsip`}>
        <Button variant="primary" onClick={() => setAdding(true)}><Plus size={16} />Tambah film</Button>
      </PageHeader>

      <div className="mb-6 flex flex-wrap gap-2">
        <input type="search" aria-label="Cari judul" placeholder="Cari judul" className="w-full sm:w-56" value={search} onChange={(e) => set('q', e.target.value)} />
        <select aria-label="Genre" value={genre} onChange={(e) => set('genre', e.target.value)}>
          <option value="">Semua genre</option>
          {genres.map((g) => <option key={g}>{g}</option>)}
        </select>
        <select aria-label="Urutkan" value={sort} onChange={(e) => set('sort', e.target.value)}>
          <option value="watched">Terakhir ditonton</option>
          <option value="rating">Rating tertinggi</option>
          <option value="release">Rilis terbaru</option>
        </select>
        <div className="ml-auto">
          <Segmented label="Tampilan" value={view} onChange={(v) => set('view', v === 'list' ? 'list' : '')}
            options={[['grid', <LayoutGrid key="g" size={16} aria-label="Grid" />], ['list', <List key="l" size={16} aria-label="Daftar" />]]} />
        </div>
      </div>

      {shown.length === 0 ? (
        <Empty title={watched.length ? 'Tidak ada film yang cocok' : 'Belum ada film'}>
          {watched.length ? 'Ubah kata kunci atau genre.' : 'Gunakan tombol Tambah film untuk memulai arsip.'}
        </Empty>
      ) : view === 'grid' ? (
        <div className={POSTER_GRID}>
          {shown.map((m) => <TitleCard key={m.id} title={{ kind: 'movie', id: m.id }} footer={formatDate(lastDate(m.id))} />)}
        </div>
      ) : (
        <ul className="divide-y divide-line">{shown.map((m) => <Row key={m.id} id={m.id} />)}</ul>
      )}
      {adding && <AddTitleDialog kind="movie" onClose={() => setAdding(false)} />}
    </>
  );
}
