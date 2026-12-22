import { num } from '../../lib/dates';
import { setRating, type RatingTarget } from '../library/actions';
import { filledCount, overallOf } from '../library/rules';
import { useLibrary } from '../library/store';
import { ASPECTS, type Aspect, type AspectScores } from '../library/types';
import { ASPECT_LABEL, RatingRadar, Stars } from './display';

const BLANK: AspectScores = { story: null, acting: null, visual: null, sound: null, enjoyment: null };
const STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

export function RatingEditor({ target }: { target: RatingTarget }) {
  const { lib, run } = useLibrary();
  const stored = lib.ratings.find((r) =>
    'movieId' in target ? r.movieId === target.movieId : r.seasonId === target.seasonId,
  );
  const scores: AspectScores = stored ?? BLANK;
  const overall = overallOf(scores);
  const set = (aspect: Aspect, value: number | null) => {
    // Nilai lain dibaca dari data terbaru, bukan dari tampilan, agar klik cepat tidak saling menimpa.
    run((l) => {
      const latest = l.ratings.find((r) =>
        'movieId' in target ? r.movieId === target.movieId : r.seasonId === target.seasonId,
      ) ?? BLANK;
      const next = Object.fromEntries(ASPECTS.map((a) => [a, a === aspect ? value : latest[a]])) as AspectScores;
      return setRating(l, target, next);
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="space-y-4">
        {ASPECTS.map((aspect) => {
          const value = scores[aspect];
          return (
            <div key={aspect} role="group" aria-label={ASPECT_LABEL[aspect]}>
              <div className="mb-1.5 flex items-baseline justify-between text-sm">
                <span className="font-medium">{ASPECT_LABEL[aspect]}</span>
                <span className="tabular-nums text-muted">{value === null ? 'Belum dinilai' : num(value)}</span>
              </div>
              <div className="flex items-stretch gap-2">
                <button type="button" onClick={() => set(aspect, 0)} aria-pressed={value === 0} aria-label={`${ASPECT_LABEL[aspect]} 0`}
                  className={`h-8 w-8 shrink-0 rounded border text-xs ${value === 0 ? 'border-accent text-accent' : 'border-line text-muted'}`}>0</button>
                <div className="flex flex-1 gap-[3px]">
                  {STEPS.map((step) => (
                    <button key={step} type="button" onClick={() => set(aspect, step)} aria-pressed={value === step}
                      aria-label={`${ASPECT_LABEL[aspect]} ${num(step)}`} title={num(step)}
                      className={`h-8 flex-1 rounded-sm transition-colors ${value !== null && step <= value ? 'bg-accent' : 'bg-card hover:bg-line'}`} />
                  ))}
                </div>
                <button type="button" onClick={() => set(aspect, null)} disabled={value === null} aria-label={`Kosongkan ${ASPECT_LABEL[aspect]}`}
                  className="shrink-0 text-xs text-muted hover:text-paper disabled:invisible">Hapus</button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="rounded-lg bg-panel p-5">
        {overall === null ? (
          <>
            <p className="display text-3xl">{filledCount(scores)}/5</p>
            <p className="mt-2 text-sm text-muted">aspek terisi. Overall muncul setelah kelimanya dinilai.</p>
          </>
        ) : (
          <>
            <p className="display text-5xl tabular-nums">{num(overall)}</p>
            <div className="mt-2"><Stars value={overall} size={18} /></div>
            <RatingRadar scores={scores} />
          </>
        )}
      </div>
    </div>
  );
}
