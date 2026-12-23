import { Download, LogOut, Upload } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, buttonClass, PageHeader, Section } from '../components/ui';
import { setProfile } from '../features/library/actions';
import { parseBackup, toCsv, toJson } from '../features/library/backup';
import { ConfirmDialog } from '../features/library/dialogs';
import { useLibrary } from '../features/library/store';
import { AccountSettings } from '../features/auth/AccountSettings';
import type { Library } from '../features/library/types';

const ACCENTS = [['#a78bfa', 'Ungu'], ['#8fb8d8', 'Biru kabut'], ['#d9b777', 'Kuningan'], ['#9cc3a0', 'Hijau sage']];
const ZONES = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'];
const PREVIEW = Boolean(import.meta.env.VITE_PREVIEW);

function download(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Settings() {
  const { lib, run, reset, today, demo, email } = useLibrary();
  const [name, setName] = useState(lib.profile.displayName);
  const [incoming, setIncoming] = useState<Library | null>(null);
  const [importError, setImportError] = useState('');
  const [confirm, setConfirm] = useState<'reset' | 'clear' | null>(null);
  const exportJson = () => download(`afterframe-${today}.json`, 'application/json', toJson(lib, new Date().toISOString()));

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImportError('');
    try {
      setIncoming(parseBackup(await file.text()));
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'File tidak bisa dibaca.');
    }
  };

  return (
    <>
      <PageHeader title="Settings" />
      <Section title="Profil">
        <form className="flex max-w-md flex-col gap-4" onSubmit={(e) => { e.preventDefault(); run((l) => setProfile(l, { ...l.profile, displayName: name.trim() }), 'Profil disimpan.'); }}>
          <label className="text-sm"><span className="mb-1.5 block text-muted">Nama tampilan</span><input required maxLength={40} pattern=".*\S.*" className="w-full" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="text-sm"><span className="mb-1.5 block text-muted">Zona waktu</span>
            <select className="w-full" value={lib.profile.timezone} onChange={(e) => run((l) => setProfile(l, { ...l.profile, timezone: e.target.value }), 'Zona waktu disimpan.')}>
              {[...new Set([...ZONES, lib.profile.timezone])].map((z) => <option key={z}>{z}</option>)}
            </select>
          </label>
          <button type="submit" className={`${buttonClass('primary')} self-start`}>Simpan profil</button>
        </form>
      </Section>
      <Section title="Warna aksen">
        <div className="flex flex-wrap gap-2">
          {ACCENTS.map(([color, label]) => (
            <Button key={color} aria-pressed={lib.profile.accentColor.toLowerCase() === color} className="aria-pressed:border-paper"
              onClick={() => run((l) => setProfile(l, { ...l.profile, accentColor: color }))}>
              <span className="h-4 w-4 rounded-full" style={{ background: color }} />{label}
            </Button>
          ))}
        </div>
      </Section>
      <Section title="Cadangan data">
        <div className="flex flex-wrap gap-2">
          <Button disabled={PREVIEW} onClick={exportJson}><Download size={16} />Export JSON</Button>
          <Button disabled={PREVIEW} onClick={() => download(`afterframe-${today}.csv`, 'text/csv', toCsv(lib))}><Download size={16} />Export CSV</Button>
          <label className={`${buttonClass()} cursor-pointer focus-within:outline-2 focus-within:outline-accent`}>
            <Upload size={16} />Import JSON<input type="file" accept="application/json,.json" className="sr-only" onChange={pick} />
          </label>
        </div>
        {PREVIEW && <p className="mt-3 text-sm text-muted">Pratinjau online memblokir unduhan. Export bisa dipakai saat aplikasi dijalankan di komputer.</p>}
        {importError && <p role="alert" className="mt-3 text-sm text-danger">{importError}</p>}
      </Section>
      <Section title="Kelola data">
        <p className="mb-4 text-sm text-muted">{demo ? 'Mode contoh: data disimpan di browser ini saja.' : 'Data tersimpan di database akun Anda.'}</p>
        <div className="flex flex-wrap gap-2">
          {reset && <Button onClick={() => setConfirm('reset')}>Kembalikan data contoh</Button>}
          <Button variant="danger" onClick={() => setConfirm('clear')}>Kosongkan arsip</Button>
        </div>
      </Section>
      <Section title="Akun">
        {demo ? (
          <>
            <p className="mb-4 max-w-lg text-sm text-muted">Mode contoh tidak punya akun. Isi .env.local untuk memakai Supabase.</p>
            <Link to="/login" className={buttonClass()}><LogOut size={16} />Lihat halaman login</Link>
          </>
        ) : <AccountSettings email={email} />}
      </Section>
      <p className="mt-12 text-xs text-muted">This product uses the TMDB API but is not endorsed or certified by TMDB. Data TMDB mulai dipakai di Phase 4.</p>

      {incoming && (
        <ConfirmDialog title="Ganti seluruh data?" confirmLabel="Ganti data" onClose={() => setIncoming(null)}
          onConfirm={() => { run(() => incoming, 'Cadangan dipulihkan.', true); setName(incoming.profile.displayName); }}>
          <p>Cadangan berisi {incoming.movies.length} film dan {incoming.series.length} series. Data sekarang akan diganti seluruhnya.</p>
          <Button className="mt-4" disabled={PREVIEW} onClick={exportJson}><Download size={16} />Unduh data sekarang dulu</Button>
        </ConfirmDialog>
      )}
      {confirm && (
        <ConfirmDialog title={confirm === 'reset' ? 'Kembalikan data contoh?' : 'Kosongkan arsip?'} confirmLabel={confirm === 'reset' ? 'Kembalikan' : 'Kosongkan'} onClose={() => setConfirm(null)}
          onConfirm={() => {
            if (confirm === 'reset') reset?.();
            else run((l) => ({ ...l, movies: [], series: [], seasons: [], episodes: [], watchHistory: [], ratings: [], reviews: [], watchlist: [], favorites: [] }), 'Arsip dikosongkan.');
          }}>
          Perubahan yang sudah Anda buat akan hilang.
        </ConfirmDialog>
      )}
    </>
  );
}
