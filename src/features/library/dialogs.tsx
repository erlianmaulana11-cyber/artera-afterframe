import { useState, type ReactNode } from 'react';
import { Button, Dialog } from '../../components/ui';
import { removeHistory, titleLosingHistory } from './actions';
import { useLibrary } from './store';

export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose }: {
  title: string; children: ReactNode; confirmLabel: string; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="text-sm text-muted">{children}</div>
      <div className="mt-6 flex justify-end gap-2">
        <Button onClick={onClose}>Batal</Button>
        <Button variant="danger" onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button>
      </div>
    </Dialog>
  );
}

/**
 * Menghapus riwayat tontonan. Jika itu riwayat terakhir sebuah judul,
 * pengguna diminta memilih dulu. Kembalikan `dialog` di dalam JSX halaman.
 */
export function useRemoveHistory(onDeleted?: () => void) {
  const { lib, run } = useLibrary();
  const [pending, setPending] = useState<string[] | null>(null);
  const [confirming, setConfirming] = useState(false);
  const close = () => { setPending(null); setConfirming(false); };

  const remove = (entryIds: string[]) => {
    if (titleLosingHistory(lib, entryIds)) setPending(entryIds);
    else run((l, _t, now) => removeHistory(l, entryIds, now), 'Catatan tontonan dihapus.');
  };

  const ref = pending && titleLosingHistory(lib, pending);
  const title = ref && (ref.kind === 'movie' ? lib.movies : lib.series).find((t) => t.id === ref.id)?.title;

  const dialog = pending && ref ? (
    <Dialog title="Ini riwayat terakhir" onClose={close}>
      {!confirming ? (
        <>
          <p className="text-sm text-muted">Setelah dihapus, “{title}” tidak punya riwayat tontonan lagi. Mau diapakan?</p>
          <div className="mt-6 flex flex-col gap-2">
            <Button variant="primary" onClick={() => { run((l, _t, now) => removeHistory(l, pending, now, 'watchlist'), 'Dipindahkan ke Watchlist.'); close(); }}>
              Pindahkan ke Watchlist
            </Button>
            <Button variant="danger" onClick={() => setConfirming(true)}>Hapus judul dan catatannya</Button>
            <Button onClick={close}>Batal</Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">Rating, review, favorit, dan riwayat “{title}” akan dihapus. Ini tidak bisa dibatalkan.</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button onClick={() => setConfirming(false)}>Kembali</Button>
            <Button variant="danger" onClick={() => {
              if (run((l, _t, now) => removeHistory(l, pending, now, 'delete'), 'Judul dihapus.')) onDeleted?.();
              close();
            }}>Hapus permanen</Button>
          </div>
        </>
      )}
    </Dialog>
  ) : null;

  return { remove, dialog };
}

export function WatchDateDialog({ title, onSave, onClose }: { title: string; onSave: (date: string) => boolean; onClose: () => void }) {
  const { today } = useLibrary();
  const [date, setDate] = useState(today);
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (onSave(date)) onClose(); }}>
        <label className="block text-sm">
          <span className="mb-1.5 block text-muted">Tanggal tonton</span>
          <input type="date" required max={today} value={date} onChange={(e) => setDate(e.target.value)} className="w-full" />
        </label>
        <div className="mt-6 flex justify-end gap-2">
          <Button onClick={onClose}>Batal</Button>
          <button type="submit" className="min-h-10 rounded-md bg-accent px-4 text-sm font-medium text-ink">Simpan tontonan</button>
        </div>
      </form>
    </Dialog>
  );
}
