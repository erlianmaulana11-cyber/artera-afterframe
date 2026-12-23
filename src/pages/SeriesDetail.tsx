import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DetailHeader } from '../components/DetailHeader';
import { Button, ProgressBar, Section } from '../components/ui';
import { deleteTitle, setStatus } from '../features/library/actions';
import { ConfirmDialog, useRemoveHistory } from '../features/library/dialogs';
import { ReviewEditor } from '../features/library/ReviewEditor';
import { historyOf, seasonsOf, seriesProgress } from '../features/library/rules';
import { useLibrary } from '../features/library/store';
import type { SeriesStatus } from '../features/library/types';
import { SeasonPanel } from '../features/series/SeasonPanel';
import { STATUS_LABEL } from '../features/series/status';
import { Unmatched } from '../features/series/Unmatched';
import { useSync } from '../features/series/useSync';
import { formatDate } from '../lib/dates';
import NotFound from './NotFound';

export default function SeriesDetail() {
  const { id = '' } = useParams();
  const { lib, run, today } = useLibrary();
  const navigate = useNavigate();
  const [open, setOpen] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const history = useRemoveHistory(() => navigate('/series'));
  const series = lib.series.find((s) => s.id === id);
  const sync = useSync(series);
  if (!series) return <NotFound />;

  const ref = { kind: 'series' as const, id };
  const seasons = seasonsOf(lib, id);
  const progress = seriesProgress(lib, id, today);
  const hasHistory = historyOf(lib, ref).length > 0;
  // Season yang hilang dari TMDB hanya tampil jika masih punya catatan.
  const shown = seasons.filter((s) =>
    !s.removedAt ||
    lib.ratings.some((r) => r.seasonId === s.id) ||
    lib.reviews.some((r) => r.seasonId === s.id) ||
    lib.episodes.some((e) => e.seasonId === s.id && lib.watchHistory.some((w) => w.episodeId === e.id)));
  const main = seasons.filter((s) => s.seasonNumber > 0 && !s.removedAt);

  return (
    <>
      <DetailHeader title={ref} onDelete={() => setDeleting(true)} facts={[
        ['Tayang perdana', formatDate(series.firstAirDate)],
        ['Genre', series.genres.join(', ')],
        ['Season', String(main.length)],
        ['Episode', String(lib.episodes.filter((e) => !e.removedAt && main.some((s) => s.id === e.seasonId)).length)],
      ]}>
        <label className="flex items-center gap-2 text-sm">
          <span className="sr-only">Status tontonan</span>
          <select className="min-h-10" value={series.status} onChange={(e) => run((l, _t, now) => setStatus(l, id, e.target.value as SeriesStatus, now), 'Status diperbarui.')}>
            {Object.entries(STATUS_LABEL).map(([key, label]) => (
              <option key={key} value={key} disabled={key === 'plan_to_watch' && hasHistory}>{label}</option>
            ))}
          </select>
        </label>
      </DetailHeader>

      <Section title="Progress">
        <ProgressBar percent={progress.percent} label="Progress series" />
        <p className="mt-2 text-sm text-muted">
          {progress.percent === null ? 'Belum tayang' : `${progress.percent}%, ${progress.done} dari ${progress.total} episode. Spesial tidak dihitung.`}
          {progress.percent === 100 && series.status === 'watching' && ' Semua sudah ditonton, ubah status menjadi Completed jika mau.'}
          {progress.percent !== null && progress.percent < 100 && series.status === 'completed' && ' Ada episode yang belum ditonton.'}
        </p>
        {sync.available && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button disabled={sync.busy} onClick={() => void sync.refresh()}>{sync.busy ? 'Memperbarui…' : 'Perbarui dari TMDB'}</Button>
            {sync.error && <p role="alert" className="text-sm text-danger">{sync.error}</p>}
          </div>
        )}
      </Section>

      <Unmatched seriesId={id} />

      <Section title="Season">
        <div className="space-y-3">
          {shown.map((s) => (
            <SeasonPanel key={s.id} season={s} open={open === s.id} onToggle={() => setOpen(open === s.id ? null : s.id)} onRemove={history.remove} />
          ))}
        </div>
      </Section>

      <Section title="Catatan series"><ReviewEditor key={id} target={{ seriesId: id }} /></Section>

      {history.dialog}
      {deleting && (
        <ConfirmDialog title="Hapus series?" confirmLabel="Hapus series" onClose={() => setDeleting(false)}
          onConfirm={() => { if (run((l) => deleteTitle(l, ref), 'Series dihapus.')) navigate('/series'); }}>
          “{series.title}” beserta semua rating, review, dan riwayat episodenya akan dihapus permanen.
        </ConfirmDialog>
      )}
    </>
  );
}
