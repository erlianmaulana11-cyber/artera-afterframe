// Catatan yang menempel pada episode atau season yang hilang dari TMDB.
import { useState } from 'react';
import { Button, Section } from '../../components/ui';
import { episodesOf, seasonsOf } from '../library/rules';
import { useLibrary } from '../library/store';
import { matchEpisode, moveSeasonRecords } from './sync';

export function Unmatched({ seriesId }: { seriesId: string }) {
  const { lib, run } = useLibrary();
  const [choice, setChoice] = useState<Record<string, string>>({});
  const seasons = seasonsOf(lib, seriesId);
  const live = seasons.filter((s) => !s.removedAt);
  const watched = new Set(lib.watchHistory.map((w) => w.episodeId));
  const lost = seasons.flatMap((s) => episodesOf(lib, s.id).filter((e) => e.removedAt && watched.has(e.id)).map((e) => ({ s, e })));
  const free = live.flatMap((s) => episodesOf(lib, s.id).filter((e) => !e.removedAt && !watched.has(e.id)).map((e) => ({ s, e })));
  const orphans = seasons.filter((s) =>
    s.removedAt && (lib.ratings.some((r) => r.seasonId === s.id) || lib.reviews.some((r) => r.seasonId === s.id)));
  if (!lost.length && !orphans.length) return null;

  const pick = (key: string, label: string, options: [string, string][]) => (
    <select className="min-h-10 w-full sm:w-72" aria-label={label} value={choice[key] ?? ''} onChange={(e) => setChoice({ ...choice, [key]: e.target.value })}>
      <option value="">Pilih pengganti</option>
      {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
    </select>
  );

  return (
    <Section title="Perlu dicocokkan">
      <p className="mb-4 max-w-xl text-sm text-muted">TMDB menghapus atau mengganti data ini. Catatan Anda masih tersimpan; pilih penggantinya jika ada.</p>
      <ul className="divide-y divide-line">
        {lost.map(({ s, e }) => (
          <li key={e.id} className="flex flex-wrap items-center gap-2 py-3">
            <p className="min-w-0 flex-1 basis-48 text-sm">{s.name}, episode {e.episodeNumber}: {e.title}</p>
            {pick(e.id, `Pengganti ${e.title}`, free.map((f) => [f.e.id, `${f.s.name}, episode ${f.e.episodeNumber}: ${f.e.title}`]))}
            <Button disabled={!choice[e.id]} onClick={() => run((l) => matchEpisode(l, e.id, choice[e.id]), 'Riwayat dipindahkan.')}>Pindahkan</Button>
          </li>
        ))}
        {orphans.map((s) => {
          const to = choice[s.id];
          const conflict = Boolean(to) && (lib.ratings.some((r) => r.seasonId === to) || lib.reviews.some((r) => r.seasonId === to));
          return (
            <li key={s.id} className="flex flex-wrap items-center gap-2 py-3">
              <p className="min-w-0 flex-1 basis-48 text-sm">Rating dan catatan {s.name} (lama)</p>
              {pick(s.id, `Pengganti ${s.name}`, live.map((x) => [x.id, x.name]))}
              <Button disabled={!to} onClick={() => run((l) => moveSeasonRecords(l, s.id, to), 'Rating dipindahkan.')}>
                {conflict ? 'Pakai yang lama' : 'Pindahkan'}
              </Button>
              {conflict && <Button onClick={() => run((l) => moveSeasonRecords(l, s.id, to, 'new'), 'Rating baru dipertahankan.')}>Pertahankan yang baru</Button>}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
