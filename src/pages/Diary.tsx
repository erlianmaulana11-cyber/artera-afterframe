import { Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Poster } from '../components/Poster';
import { Empty, PageHeader } from '../components/ui';
import { useRemoveHistory } from '../features/library/dialogs';
import { movieOverall, seasonOverall } from '../features/library/rules';
import { useLibrary } from '../features/library/store';
import { Score } from '../features/rating/display';
import { formatDate } from '../lib/dates';

export default function Diary() {
  const { lib } = useLibrary();
  const navigate = useNavigate();
  const history = useRemoveHistory(() => navigate('/diary'));

  // Episode dari season yang sama pada hari yang sama dijadikan satu entri.
  const groups = new Map<string, { date: string; ids: string[]; movieId: string | null; seasonId: string | null; numbers: number[] }>();
  for (const w of lib.watchHistory) {
    const episode = w.episodeId ? lib.episodes.find((e) => e.id === w.episodeId) : null;
    const key = `${w.watchedOn}|${w.movieId ?? episode!.seasonId}`;
    const g = groups.get(key) ?? { date: w.watchedOn, ids: [], movieId: w.movieId, seasonId: episode?.seasonId ?? null, numbers: [] };
    g.ids.push(w.id);
    if (episode) g.numbers.push(episode.episodeNumber);
    groups.set(key, g);
  }
  const months = new Map<string, ReturnType<typeof groups.get>[]>();
  for (const g of [...groups.values()].sort((a, b) => b.date.localeCompare(a.date))) {
    const month = g.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), g]);
  }

  return (
    <>
      <PageHeader title="Diary" note="Riwayat tontonan, terbaru di atas." />
      {months.size === 0 && <Empty title="Diary masih kosong">Tandai film atau episode sudah ditonton untuk mengisinya.</Empty>}
      {[...months].map(([month, rows]) => (
        <section key={month} className="mb-10">
          <h2 className="display mb-2 border-b border-line pb-2 text-lg">
            {new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`))}
          </h2>
          <ul className="divide-y divide-line">
            {rows.map((g) => {
              const movie = lib.movies.find((m) => m.id === g!.movieId);
              const season = lib.seasons.find((s) => s.id === g!.seasonId);
              const series = lib.series.find((s) => s.id === season?.seriesId);
              const item = (movie ?? series)!;
              const review = lib.reviews.find((r) => (movie ? r.movieId === movie.id : r.seasonId === season!.id));
              const note = review?.thoughts || review?.moments || review?.liked;
              const nums = g!.numbers.sort((a, b) => a - b);
              return (
                <li key={g!.ids[0]} className="flex gap-4 py-4">
                  <time dateTime={g!.date} className="display w-8 shrink-0 text-2xl tabular-nums text-muted" title={formatDate(g!.date)}>{Number(g!.date.slice(8))}</time>
                  <Link to={movie ? `/movies/${movie.id}` : `/series/${series!.id}`} className="w-12 shrink-0 self-start"><Poster title={item.title} seed={item.tmdbId} path={item.posterPath} /></Link>
                  <div className="min-w-0 flex-1">
                    <Link to={movie ? `/movies/${movie.id}` : `/series/${series!.id}`} className="font-medium hover:text-accent">{item.title}</Link>
                    <p className="text-xs text-muted">{movie ? 'Film' : `Series, ${season!.name}, episode ${nums.join(', ')}`}</p>
                    <p className="mt-1 text-sm"><Score value={movie ? movieOverall(lib, movie.id) : seasonOverall(lib, season!.id)} /></p>
                    {note && <p className="mt-1 line-clamp-2 font-serif text-muted">{note}</p>}
                  </div>
                  <button type="button" aria-label={`Hapus entri ${item.title} ${formatDate(g!.date)}`} onClick={() => history.remove(g!.ids)} className="self-start p-2 text-muted hover:text-danger"><Trash2 size={16} /></button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {history.dialog}
    </>
  );
}
