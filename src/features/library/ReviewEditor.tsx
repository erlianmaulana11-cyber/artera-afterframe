import { useState } from 'react';
import { Button } from '../../components/ui';
import { setReview, type ReviewTarget } from './actions';
import { useLibrary } from './store';
import type { ReviewText } from './types';

const FIELDS: [keyof ReviewText, string][] = [
  ['thoughts', 'Pendapat pribadi'],
  ['liked', 'Yang disukai'],
  ['disliked', 'Yang tidak disukai'],
  ['moments', 'Momen yang membekas'],
];

export function ReviewEditor({ target }: { target: ReviewTarget }) {
  const { lib, run } = useLibrary();
  const review = lib.reviews.find((r) =>
    'movieId' in target ? r.movieId === target.movieId
      : 'seriesId' in target ? r.seriesId === target.seriesId
        : r.seasonId === target.seasonId,
  );
  const [draft, setDraft] = useState<ReviewText | null>(null);

  if (draft) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (run((l) => setReview(l, target, draft), 'Catatan disimpan.')) setDraft(null);
        }}
        className="space-y-4"
      >
        {FIELDS.map(([key, label]) => (
          <label key={key} className="block text-sm">
            <span className="mb-1.5 block text-muted">{label}</span>
            <textarea rows={3} className="w-full font-serif !text-base" value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
          </label>
        ))}
        <div className="flex gap-2">
          <button type="submit" className="min-h-10 rounded-md bg-accent px-4 text-sm font-medium text-ink">Simpan catatan</button>
          <Button onClick={() => setDraft(null)}>Batal</Button>
        </div>
      </form>
    );
  }

  const filled = FIELDS.filter(([key]) => review?.[key].trim());
  const start = () => setDraft(Object.fromEntries(FIELDS.map(([k]) => [k, review?.[k] ?? ''])) as unknown as ReviewText);
  return (
    <div>
      {filled.length === 0 ? (
        <p className="mb-4 text-sm text-muted">Belum ada catatan. Tulis apa yang tertinggal setelah menontonnya.</p>
      ) : (
        <dl className="mb-4 grid gap-6 sm:grid-cols-2">
          {filled.map(([key, label]) => (
            <div key={key}>
              <dt className="mb-1 text-sm text-muted">{label}</dt>
              <dd className="whitespace-pre-wrap break-words font-serif text-lg leading-relaxed">{review![key]}</dd>
            </div>
          ))}
        </dl>
      )}
      <Button onClick={start}>{filled.length ? 'Ubah catatan' : 'Tulis catatan'}</Button>
    </div>
  );
}
