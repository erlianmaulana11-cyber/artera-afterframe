import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { POSTER_GRID, TitleCard } from '../components/TitleCard';
import { Button, Empty, PageHeader, Segmented } from '../components/ui';
import { logMovie, removeFromWatchlist, setStatus } from '../features/library/actions';
import { ConfirmDialog, WatchDateDialog } from '../features/library/dialogs';
import { hasRecords } from '../features/library/rules';
import { useLibrary } from '../features/library/store';
import type { TitleRef } from '../features/library/types';
import { formatDate } from '../lib/dates';

export default function Watchlist() {
  const { lib, run } = useLibrary();
  const navigate = useNavigate();
  const [type, setType] = useState<'all' | 'movie' | 'series'>('all');
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState('new');
  const [watching, setWatching] = useState<TitleRef | null>(null);
  const [removing, setRemoving] = useState<TitleRef | null>(null);

  const titleOf = (ref: TitleRef) => (ref.kind === 'movie' ? lib.movies : lib.series).find((t) => t.id === ref.id)!.title;
  const entries = lib.watchlist
    .map((w) => ({ ...w, ref: (w.movieId ? { kind: 'movie', id: w.movieId } : { kind: 'series', id: w.seriesId! }) as TitleRef }))
    .filter((w) => type === 'all' || w.ref.kind === type)
    .filter((w) => titleOf(w.ref).toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (order === 'new' ? b.addedAt.localeCompare(a.addedAt) : a.addedAt.localeCompare(b.addedAt)));

  const remove = (ref: TitleRef) => run((l, _t, now) => removeFromWatchlist(l, ref, now), 'Dihapus dari Watchlist.');

  return (
    <>
      <PageHeader title="Watchlist" note="Yang ingin ditonton. Tambahkan dari halaman Movies atau TV Series." />
      <div className="mb-6 flex flex-wrap gap-2">
        <Segmented label="Jenis" value={type} onChange={setType} options={[['all', 'Semua'], ['movie', 'Film'], ['series', 'Series']]} />
        <input type="search" aria-label="Cari judul" placeholder="Cari judul" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Urutkan" value={order} onChange={(e) => setOrder(e.target.value)}>
          <option value="new">Terbaru ditambahkan</option>
          <option value="old">Terlama ditambahkan</option>
        </select>
      </div>
      {entries.length === 0 ? (
        <Empty title="Watchlist kosong">{lib.watchlist.length ? 'Tidak ada yang cocok dengan filter.' : 'Saat menambah judul, pilih Watchlist atau Plan to Watch.'}</Empty>
      ) : (
        <div className={POSTER_GRID}>
          {entries.map((w) => (
            <div key={w.id}>
              <TitleCard title={w.ref} footer={`Ditambahkan ${formatDate(w.addedAt)}`} />
              <div className="mt-2 flex flex-col gap-1.5">
                <Button onClick={() => {
                  if (w.ref.kind === 'movie') setWatching(w.ref);
                  else if (run((l, _t, now) => setStatus(l, w.ref.id, 'watching', now), 'Status menjadi Watching.')) navigate(`/series/${w.ref.id}`);
                }}>{w.ref.kind === 'movie' ? 'Sudah ditonton' : 'Mulai menonton'}</Button>
                <button type="button" className="min-h-9 text-xs text-muted hover:text-danger"
                  onClick={() => (hasRecords(lib, w.ref) || w.ref.kind === 'series' ? setRemoving(w.ref) : remove(w.ref))}>Hapus</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {watching && (
        <WatchDateDialog title={titleOf(watching)} onClose={() => setWatching(null)}
          onSave={(date) => run((l) => logMovie(l, watching.id, date), 'Dipindahkan ke koleksi Movies.')} />
      )}
      {removing && (
        <ConfirmDialog title="Hapus dari Watchlist?" confirmLabel="Hapus" onClose={() => setRemoving(null)} onConfirm={() => remove(removing)}>
          {removing.kind === 'movie'
            ? `“${titleOf(removing)}” punya catatan. Film dan catatannya akan dihapus.`
            : hasRecords(lib, removing)
              ? `“${titleOf(removing)}” punya catatan, jadi tetap disimpan dengan status On Hold.`
              : `“${titleOf(removing)}” akan dihapus dari arsip.`}
        </ConfirmDialog>
      )}
    </>
  );
}
