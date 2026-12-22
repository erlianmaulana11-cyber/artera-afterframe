import { Link } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Backdrop } from '../components/Poster';
import { PosterRail, useTitle } from '../components/TitleCard';
import { buttonClass, Empty, Section } from '../components/ui';
import { Stars } from '../features/rating/display';
import { historyOf, lastWatchedOn } from '../features/library/rules';
import { computeStats } from '../features/library/stats';
import { useLibrary } from '../features/library/store';
import type { TitleRef } from '../features/library/types';
import { formatDate, monthLabel, num } from '../lib/dates';
import { CHART_AXIS, CHART_TOOLTIP } from '../lib/chart';

function greeting(timezone: string) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: timezone }).format(new Date()));
  return hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 19 ? 'Selamat sore' : 'Selamat malam';
}

/** Tontonan terakhir, beserta apa yang tertinggal darinya. */
function Latest({ title }: { title: TitleRef }) {
  const { lib } = useLibrary();
  const { item, overall, href } = useTitle(title);
  const review = lib.reviews.find((r) => (title.kind === 'movie' ? r.movieId : r.seriesId) === title.id);
  const line = review?.moments || review?.thoughts || item.synopsis;
  const own = Boolean(review?.moments || review?.thoughts);
  return (
    <article className="relative overflow-hidden rounded-lg border border-line">
      <div className="absolute inset-0"><Backdrop seed={item.tmdbId} /></div>
      <div className="absolute inset-0 bg-ink/75" />
      <div className="relative flex min-h-80 flex-col justify-end p-5 sm:p-8">
        <p className="text-sm text-muted">Terakhir ditonton {formatDate(lastWatchedOn(lib, title)!)}</p>
        <h2 className="display mt-2 max-w-xl text-3xl sm:text-5xl">{item.title}</h2>
        {overall !== null && (
          <div className="mt-3 flex items-center gap-3"><Stars value={overall} size={18} /><span className="tabular-nums">{num(overall)}</span></div>
        )}
        <p className={`mt-4 max-w-xl font-serif text-xl leading-snug ${own ? 'italic' : ''}`}>{own ? `“${line}”` : line}</p>
        <div className="mt-6"><Link to={href} className={buttonClass('primary')}>Buka catatan</Link></div>
      </div>
    </article>
  );
}

export default function Overview() {
  const { lib, today } = useLibrary();
  const stats = computeStats(lib, today);
  const refs: TitleRef[] = [
    ...lib.movies.map((m) => ({ kind: 'movie' as const, id: m.id })),
    ...lib.series.map((s) => ({ kind: 'series' as const, id: s.id })),
  ];
  const addedAt = new Map([...lib.movies, ...lib.series].map((t) => [t.id, t.createdAt]));
  const recent = refs
    .filter((r) => historyOf(lib, r).length > 0)
    .sort((a, b) => lastWatchedOn(lib, b)!.localeCompare(lastWatchedOn(lib, a)!));
  const added = [...refs].sort((a, b) => addedAt.get(b.id)!.localeCompare(addedAt.get(a.id)!)).slice(0, 10);
  const favorites = lib.favorites.map((f): TitleRef => (f.movieId ? { kind: 'movie', id: f.movieId } : { kind: 'series', id: f.seriesId! }));

  const figures: [string, string][] = [
    [String(stats.moviesWatched), 'film ditonton'],
    [String(stats.seriesCompleted), 'series selesai'],
    [String(stats.episodesWatched), 'episode ditonton'],
    [stats.movieAverage === null ? '—' : num(stats.movieAverage), 'rata-rata film'],
    [stats.seriesAverage === null ? '—' : num(stats.seriesAverage), 'rata-rata series'],
  ];

  return (
    <>
      <h1 className="display mb-6 text-2xl sm:text-3xl">{greeting(lib.profile.timezone)}, {lib.profile.displayName}.</h1>
      {recent.length > 0 ? <Latest title={recent[0]} /> : (
        <Empty title="Arsip masih kosong">
          <p>Tambahkan film pertama dari halaman Movies.</p>
          <Link to="/movies" className={`${buttonClass('primary')} mt-4`}>Buka Movies</Link>
        </Empty>
      )}

      <dl className="mt-8 grid grid-cols-2 gap-y-6 border-y border-line py-6 sm:grid-cols-5">
        {figures.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="display text-3xl tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      {recent.length > 0 && <Section title="Baru ditonton"><PosterRail titles={recent.slice(0, 10)} /></Section>}
      {added.length > 0 && <Section title="Baru ditambahkan"><PosterRail titles={added} /></Section>}
      {stats.ratedMovies.length > 0 && (
        <Section title="Film dengan rating tertinggi">
          <PosterRail titles={stats.ratedMovies.slice(0, 6).map((r) => ({ kind: 'movie', id: r.item.id }))} />
        </Section>
      )}
      {stats.ratedSeries.length > 0 && (
        <Section title="Series dengan rating tertinggi">
          <PosterRail titles={stats.ratedSeries.slice(0, 6).map((r) => ({ kind: 'series', id: r.item.id }))} />
        </Section>
      )}
      <Section title="Favorit" action={<Link to="/favorites" className="text-sm text-muted hover:text-accent">Lihat semua</Link>}>
        {favorites.length ? <PosterRail titles={favorites} /> : <Empty title="Belum ada favorit">Tandai judul dengan ikon hati di halaman detail.</Empty>}
      </Section>
      <Section title="Aktivitas 12 bulan">
        <div className="h-52">
          <ResponsiveContainer>
            <BarChart data={stats.monthly.map((m) => ({ ...m, label: monthLabel(m.month) }))}>
              <XAxis dataKey="label" {...CHART_AXIS} />
              <YAxis allowDecimals={false} width={28} {...CHART_AXIS} />
              <Tooltip {...CHART_TOOLTIP} />
              <Bar dataKey="film" name="Film" stackId="a" fill="var(--color-accent)" isAnimationActive={false} />
              <Bar dataKey="episode" name="Episode" stackId="a" fill="#6b6880" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>
    </>
  );
}
