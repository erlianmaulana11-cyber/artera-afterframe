import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Poster } from '../../components/Poster';
import { Button, Dialog, Segmented } from '../../components/ui';
import { STATUS_LABEL } from '../series/status';
import { addMovie, addSeries, newId, type CatalogMovie, type CatalogSeries } from './actions';
import { searchTitles, titleDetails, USES_TMDB, type SearchResult } from './source';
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

export function AddTitleDialog({ kind, onClose }: { kind: 'movie' | 'series'; onClose: () => void }) {
  const { lib, run, today } = useLibrary();
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const query = useDebounced(term, 400);
  const [chosen, setChosen] = useState<SearchResult | null>(null);
  const details = useQuery({ queryKey: ['title', kind, chosen?.tmdbId], queryFn: () => titleDetails(kind, chosen!.tmdbId), enabled: chosen !== null, retry: false });
  const picked = chosen ? details.data : undefined;
  const [mode, setMode] = useState<'watched' | 'watchlist'>('watched');
  const [date, setDate] = useState(today);
  const [status, setStatus] = useState<SeriesStatus>('watching');
  const results = useQuery({ queryKey: ['search', kind, query], queryFn: () => searchTitles(kind, query), retry: false });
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
      {chosen && !picked ? (
        <div className="py-8 text-center text-sm">
          {details.isError ? (
            <>
              <p role="alert" className="text-danger">{details.error.message}</p>
              <div className="mt-4 flex justify-center gap-2">
                <Button onClick={() => setChosen(null)}>Kembali</Button>
                <Button onClick={() => void details.refetch()}>Coba lagi</Button>
              </div>
            </>
          ) : <p role="status" className="text-muted">Mengambil detail “{chosen.title}”…</p>}
        </div>
      ) : picked ? (
        <form onSubmit={(e) => { e.preventDefault(); save(); }}>
          <div className="flex gap-4">
            <div className="w-24 shrink-0"><Poster title={picked.title} seed={picked.tmdbId} path={picked.posterPath} /></div>
            <div>
              <h3 className="display text-lg">{picked.title}</h3>
              <p className="mt-2 line-clamp-6 text-sm text-muted">{picked.synopsis || 'Belum ada sinopsis.'}</p>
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
            <Button onClick={() => setChosen(null)}>Kembali</Button>
            <button type="submit" className="min-h-10 rounded-md bg-accent px-4 text-sm font-medium text-ink">Tambahkan</button>
          </div>
        </form>
      ) : (
        <>
          <input autoFocus type="search" className="w-full" placeholder="Ketik judul" aria-label="Cari judul" value={term} onChange={(e) => setTerm(e.target.value)} />
          <p className="mt-2 text-xs text-muted">{USES_TMDB ? 'Hasil pencarian dari TMDB.' : 'Mode contoh: katalog berisi judul fiktif.'}</p>
          <div className="mt-4" aria-live="polite">
            {results.isPending ? (
              <p className="py-6 text-center text-sm text-muted">Mencari…</p>
            ) : results.isError ? (
              <p className="py-6 text-center text-sm text-danger">{results.error.message} <button type="button" className="underline" onClick={() => results.refetch()}>Coba lagi</button></p>
            ) : results.data.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">{USES_TMDB && !query.trim() ? 'Ketik judul untuk mulai mencari.' : 'Tidak ada judul yang cocok. Coba kata lain.'}</p>
            ) : (
              <ul className="divide-y divide-line">
                {results.data.map((item) => (
                  <li key={item.tmdbId} className="flex items-center gap-3 py-2.5">
                    <div className="w-10 shrink-0"><Poster title={item.title} seed={item.tmdbId} path={item.posterPath} /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-muted">{item.date.slice(0, 4) || 'Tahun tidak diketahui'}{item.originalTitle !== item.title && `, ${item.originalTitle}`}</p>
                    </div>
                    {owned.has(item.tmdbId)
                      ? <span className="text-xs text-muted">Sudah ada</span>
                      : <Button onClick={() => setChosen(item)}>Pilih</Button>}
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
