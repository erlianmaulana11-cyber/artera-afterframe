import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DetailHeader } from '../components/DetailHeader';
import { Button, Section } from '../components/ui';
import { deleteTitle, logMovie, setWatchDate } from '../features/library/actions';
import { ConfirmDialog, useRemoveHistory, WatchDateDialog } from '../features/library/dialogs';
import { ReviewEditor } from '../features/library/ReviewEditor';
import { RatingEditor } from '../features/rating/RatingEditor';
import { hasRecords, historyOf } from '../features/library/rules';
import { useLibrary } from '../features/library/store';
import { formatDate } from '../lib/dates';
import NotFound from './NotFound';

export default function MovieDetail() {
  const { id = '' } = useParams();
  const { lib, run, today } = useLibrary();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<'log' | 'delete' | null>(null);
  const history = useRemoveHistory(() => navigate('/movies'));
  const movie = lib.movies.find((m) => m.id === id);
  if (!movie) return <NotFound />;

  const ref = { kind: 'movie' as const, id };
  const entries = [...historyOf(lib, ref)].sort((a, b) => b.watchedOn.localeCompare(a.watchedOn));
  const watched = entries.length > 0;

  return (
    <>
      <DetailHeader title={ref} onDelete={() => setDialog('delete')} facts={[
        ['Rilis', formatDate(movie.releaseDate)],
        ['Durasi', `${movie.runtime} menit`],
        ['Genre', movie.genres.join(', ')],
      ]}>
        <Button variant="primary" onClick={() => setDialog('log')}><Plus size={16} />{watched ? 'Tonton ulang' : 'Tandai sudah ditonton'}</Button>
      </DetailHeader>

      {!watched && !hasRecords(lib, ref) ? (
        <Section title="Masih di Watchlist">
          <p className="text-sm text-muted">Rating dan review terbuka setelah film ditandai sudah ditonton.</p>
        </Section>
      ) : (
        <>
          <Section title="Rating"><RatingEditor target={{ movieId: id }} /></Section>
          <Section title="Catatan"><ReviewEditor key={id} target={{ movieId: id }} /></Section>
        </>
      )}

      {watched && (
        <Section title="Riwayat tontonan">
          <ul className="space-y-2">
            {entries.map((w, i) => (
              <li key={w.id} className="flex items-center gap-3">
                <input type="date" aria-label={`Tanggal tontonan ${i + 1}`} max={today} value={w.watchedOn}
                  onChange={(e) => e.target.value && run((l, t) => setWatchDate(l, w.id, e.target.value, t), 'Tanggal diperbarui.')} />
                <button type="button" onClick={() => history.remove([w.id])} aria-label={`Hapus tontonan ${formatDate(w.watchedOn)}`} className="p-2 text-muted hover:text-danger"><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {history.dialog}
      {dialog === 'log' && (
        <WatchDateDialog title={movie.title} onClose={() => setDialog(null)} onSave={(date) => run((l) => logMovie(l, id, date), 'Tontonan dicatat.')} />
      )}
      {dialog === 'delete' && (
        <ConfirmDialog title="Hapus film?" confirmLabel="Hapus film" onClose={() => setDialog(null)}
          onConfirm={() => { if (run((l) => deleteTitle(l, ref), 'Film dihapus.')) navigate('/movies'); }}>
          “{movie.title}” beserta rating, review, dan riwayatnya akan dihapus permanen.
        </ConfirmDialog>
      )}
    </>
  );
}
