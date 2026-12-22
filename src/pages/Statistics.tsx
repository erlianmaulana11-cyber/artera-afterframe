import { Bar, BarChart, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Empty, PageHeader, Section } from '../components/ui';
import { computeStats } from '../features/library/stats';
import { useLibrary } from '../features/library/store';
import { CHART_AXIS, CHART_TOOLTIP } from '../lib/chart';
import { monthLabel, num } from '../lib/dates';

function Chart({ data, x, bars, layout = 'horizontal' }: {
  data: object[]; x: string; bars: [key: string, name: string, color: string][]; layout?: 'horizontal' | 'vertical';
}) {
  const vertical = layout === 'vertical';
  return (
    <div style={{ height: vertical ? Math.max(data.length * 34, 120) : 224 }}>
      <ResponsiveContainer>
        <BarChart data={data} layout={layout}>
          <XAxis {...CHART_AXIS} {...(vertical ? { type: 'number' as const, allowDecimals: false } : { dataKey: x })} />
          <YAxis {...CHART_AXIS} {...(vertical ? { type: 'category' as const, dataKey: x, width: 110 } : { width: 28, allowDecimals: false })} />
          <Tooltip {...CHART_TOOLTIP} />
          {bars.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
          {bars.map(([key, name, color]) => <Bar key={key} dataKey={key} name={name} fill={color} stackId="s" isAnimationActive={false} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const ACTIVITY: [string, string, string][] = [['film', 'Film', 'var(--color-accent)'], ['episode', 'Episode', '#6b6880']];

export default function Statistics() {
  const { lib, today } = useLibrary();
  const s = computeStats(lib, today);
  if (lib.watchHistory.length === 0) {
    return (<><PageHeader title="Statistics" /><Empty title="Belum ada yang bisa dihitung">Statistik muncul setelah ada tontonan.</Empty></>);
  }
  const facts: [string, string][] = [
    ['Film ditonton', String(s.moviesWatched)],
    ['Series selesai', String(s.seriesCompleted)],
    ['Episode ditonton', String(s.episodesWatched)],
    ['Jam menonton', String(s.hours)],
    ['Rata-rata film', s.movieAverage === null ? '—' : num(s.movieAverage)],
    ['Rata-rata series', s.seriesAverage === null ? '—' : num(s.seriesAverage)],
    ['Film terbaik', s.ratedMovies[0]?.item.title ?? '—'],
    ['Series terbaik', s.ratedSeries[0]?.item.title ?? '—'],
    ['Genre paling sering', s.mostWatchedGenre ?? '—'],
    ['Genre rating tertinggi', s.highestRatedGenre ?? '—'],
  ];
  return (
    <>
      <PageHeader title="Statistics" note="Dihitung langsung dari isi arsip." />
      <dl className="grid gap-x-10 sm:grid-cols-2">
        {facts.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="display text-right text-lg tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <Section title="Aktivitas bulanan"><Chart data={s.monthly.map((m) => ({ ...m, label: monthLabel(m.month) }))} x="label" bars={ACTIVITY} /></Section>
      <Section title="Aktivitas tahunan"><Chart data={s.yearly} x="year" bars={ACTIVITY} /></Section>
      <Section title="Sebaran rating"><Chart data={s.distribution} x="range" bars={[['jumlah', 'Judul', 'var(--color-accent)']]} /></Section>
      <Section title="Genre"><Chart data={s.genres} x="name" layout="vertical" bars={[['count', 'Judul', 'var(--color-accent)']]} /></Section>
      <Section title="Film dan series">
        <Chart data={[{ jenis: 'Film', jumlah: s.moviesWatched }, { jenis: 'Series', jumlah: s.seriesWatched }]} x="jenis" layout="vertical" bars={[['jumlah', 'Judul ditonton', 'var(--color-accent)']]} />
      </Section>
    </>
  );
}
