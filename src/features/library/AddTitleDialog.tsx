import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Poster } from '../../components/Poster';
import { Button, Dialog, Segmented } from '../../components/ui';
import { STATUS_LABEL } from '../series/status';
import { addMovie, addSeries, newId, type CatalogMovie, type CatalogSeries } from './actions';
import { MOVIES, SERIES } from './catalog';
import { useLibrary } from './store';
import type { SeriesStatus } from './types';

function useDebounced(value: string, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** Meniru pencarian TMDB. Phase 4 mengganti fungsi ini dengan panggilan ke /api/tmdb. */
async function searchCatalog(kind: 'movie' | 'series', term: string): Promise<(CatalogMovie | CatalogSeries)[]> {
  await new Promise((done) => setTimeout(done, 250));
  const list: (CatalogMovie | CatalogSeries)[] = kind === 'movie' ? MOVIES : SERIES;
  const q = term.trim().toLowerCase();
  return list.filter((t) => `${t.title} ${t.originalTitle}`.toLowerCase().includes(q));
}

export function AddTitleDialog({ kind, onClose }: { kind: 'movie' | 'series'; onClose: () => void }) {
  const { lib, run, today } = useLibrary();
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const query = useDebounced(term);
  const [picked, setPicked] = useState<CatalogMovie | CatalogSeries | null>(null);
  const [mode, setMode] = useState<'watched' | 'watchlist'>('watched');
  const [date, setDate] = useState(today);
  const [status, setStatus] = useState<SeriesStatus>('watching');
  const results = useQuery({ queryKey: ['search', kind, query], queryFn: () => searchCatalog(kind, query) });
  const owned = new Set((kind === 'movie' ? lib.movies : lib.series).map((t) => t.tmdbId));

  const save = () => {
    const id = newId();
    const ok = run((l, _t, now) =>
      kind === 'movie'
        ? addMovie(l, picked as CatalogMovie, mode === 'watched' ? date : null, now, id)
        : addSeries(l, picked as CatalogSeries, status, now, id),
    `“${picked!.title}” ditambahkan.`);
    if (!ok) return;
    onClose();
    navigate(`/${kind === 'movie' ? 'movies' : 'series'}/${id}`);
  };

  return (
    <Dialog title={kind === 'movie' ? 'Tambah film' : 'Tambah series'} onClose={onClose}>
      {picked ? (
        <form onSubmit={(e) => { e.preventDefault(); save(); }}>
          <div className="flex gap-4">
            <div className="w-24 shrink-0"><Poster title={picked.title} seed={picked.tmdbId} /></div>
            <div>
              <h3 className="display text-lg">{picked.title}</h3>
              <p className="mt-2 text-sm text-muted">{picked.synopsis}</p>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {kind === 'movie' ? (
              <>
                <Segmented label="Simpan sebagai" value={mode} onChange={setMode} options={[['watched', 'Sudah ditonton'], ['watchlist', 'Watchlist']]} />
                {mode === 'watched' && (
                  <label className="block text-sm">
                    <span className="mb-1.5 block text-muted">Tanggal tonton</span>
                    <input type="date" required max={today} value={date} onChange={(e) => setDate(e.target.value)} className="w-full" />
                  </label>
                )}
              </>
            ) : (
              <label className="block text-sm">
                <span className="mb-1.5 block text-muted">Status tontonan</span>
                <select className="w-full" value={status} onChange={(e) => setStatus(e.target.value as SeriesStatus)}>
                  {Object.entries(STATUS_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
            )}
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <Button onClick={() => setPicked(null)}>Kembali</Button>
            <button type="submit" className="min-h-10 rounded-md bg-accent px-4 text-sm font-medium text-ink">Tambahkan</button>
          </div>
        </form>
      ) : (
        <>
          <input autoFocus type="search" className="w-full" placeholder="Ketik judul" aria-label="Cari judul" value={term} onChange={(e) => setTerm(e.target.value)} />
          <p className="mt-2 text-xs text-muted">Katalog contoh berisi judul fiktif. Pencarian TMDB menyusul di Phase 4.</p>
          <div className="mt-4" aria-live="polite">
            {results.isPending ? (
              <p className="py-6 text-center text-sm text-muted">Mencari…</p>
            ) : results.isError ? (
              <p className="py-6 text-center text-sm text-danger">Pencarian gagal. <button type="button" className="underline" onClick={() => results.refetch()}>Coba lagi</button></p>
            ) : results.data.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">Tidak ada judul yang cocok. Coba kata lain.</p>
            ) : (
              <ul className="divide-y divide-line">
                {results.data.map((item) => (
                  <li key={item.tmdbId} className="flex items-center gap-3 py-2.5">
                    <div className="w-10 shrink-0"><Poster title={item.title} seed={item.tmdbId} /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-muted">{('releaseDate' in item ? item.releaseDate : item.firstAirDate).slice(0, 4)}, {item.genres.join(', ')}</p>
                    </div>
                    {owned.has(item.tmdbId)
                      ? <span className="text-xs text-muted">Sudah ada</span>
                      : <Button onClick={() => setPicked(item)}>Pilih</Button>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </Dialog>
  );
}
