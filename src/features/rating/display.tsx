import { Star } from 'lucide-react';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from 'recharts';
import { num } from '../../lib/dates';
import { ASPECTS, type Aspect, type AspectScores } from '../library/types';

export const ASPECT_LABEL: Record<Aspect, string> = {
  story: 'Story', acting: 'Acting', visual: 'Visual', sound: 'Sound', enjoyment: 'Enjoyment',
};

/** "Sidik rating": lima batang, satu per aspek. Titik = belum dinilai. */
export function AspectMark({ scores }: { scores: AspectScores }) {
  const label = ASPECTS.map((a) => `${ASPECT_LABEL[a]} ${scores[a] === null ? 'belum dinilai' : num(scores[a])}`).join(', ');
  return (
    <span role="img" aria-label={label} title={label} className="inline-flex h-4 items-end gap-[3px]">
      {ASPECTS.map((a) => {
        const v = scores[a];
        return (
          <span key={a} className={`w-[3px] rounded-sm ${v === null ? 'bg-line' : 'bg-accent'}`} style={{ height: v === null ? 3 : 3 + (v / 5) * 13 }} />
        );
      })}
    </span>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const row = (filled: boolean) =>
    [0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} className="shrink-0" fill={filled ? 'currentColor' : 'none'} />);
  return (
    <span role="img" aria-label={`${num(value)} dari 5`} className="relative inline-flex text-accent">
      <span className="inline-flex opacity-40">{row(false)}</span>
      <span className="absolute inset-y-0 left-0 inline-flex overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>{row(true)}</span>
    </span>
  );
}

export function Score({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted">Belum ada overall</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Star size={13} fill="currentColor" className="text-accent" aria-hidden="true" />
      <span className="font-semibold tabular-nums">{num(value)}</span>
    </span>
  );
}

export function RatingRadar({ scores }: { scores: AspectScores }) {
  const data = ASPECTS.map((a) => ({ aspect: ASPECT_LABEL[a], value: scores[a] }));
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="70%">
          <PolarGrid stroke="var(--color-line)" />
          <PolarAngleAxis dataKey="aspect" tick={{ fill: 'var(--color-muted)', fontSize: 12 }} />
          <PolarRadiusAxis domain={[0, 5]} tick={false} axisLine={false} />
          <Radar dataKey="value" stroke="var(--color-accent)" fill="var(--color-accent)" fillOpacity={0.28} isAnimationActive={false} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
