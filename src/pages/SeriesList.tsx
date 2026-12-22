import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { POSTER_GRID, TitleCard } from '../components/TitleCard';
import { Button, Empty, PageHeader, ProgressBar } from '../components/ui';
import { AddTitleDialog } from '../features/library/AddTitleDialog';
import { seriesProgress } from '../features/library/rules';
import { useLibrary } from '../features/library/store';
import { STATUS_LABEL } from '../features/series/status';

export default function SeriesList() {
  const { lib, today } = useLibrary();
  const [params, setParams] = useSearchParams();
  const [adding, setAdding] = useState(false);
  const status = params.get('status') ?? '';
  const search = params.get('q') ?? '';
  const set = (key: string, value: string) => {
    setParams((p) => { if (value) p.set(key, value); else p.delete(key); return p; }, { replace: true });
  };
  const shown = lib.series
    .filter((s) => !status || s.status === status)
    .filter((s) => s.title.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <>
      <PageHeader title="TV Series" note={`${lib.series.length} series di arsip`}>
        <Button variant="primary" onClick={() => setAdding(true)}><Plus size={16} />Tambah series</Button>
      </PageHeader>
      <div className="mb-6 flex flex-wrap gap-2">
        <input type="search" aria-label="Cari judul" placeholder="Cari judul" className="w-full sm:w-56" value={search} onChange={(e) => set('q', e.target.value)} />
        <select aria-label="Status" value={status} onChange={(e) => set('status', e.target.value)}>
          <option value="">Semua status</option>
          {Object.entries(STATUS_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>
      {shown.length === 0 ? (
        <Empty title="Tidak ada series di sini">{lib.series.length ? 'Ubah kata kunci atau status.' : 'Gunakan tombol Tambah series untuk memulai.'}</Empty>
      ) : (
        <div className={POSTER_GRID}>
          {shown.map((s) => {
            const p = seriesProgress(lib, s.id, today);
            return (
              <TitleCard key={s.id} title={{ kind: 'series', id: s.id }} footer={
                <>
                  <ProgressBar percent={p.percent} label={`Progress ${s.title}`} />
                  <p className="mt-1.5">{STATUS_LABEL[s.status]}, {p.percent === null ? 'belum tayang' : `${p.done}/${p.total} episode`}</p>
                </>
              } />
            );
          })}
        </div>
      )}
      {adding && <AddTitleDialog kind="series" onClose={() => setAdding(false)} />}
    </>
  );
}
