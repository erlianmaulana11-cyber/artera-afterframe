import { ChevronDown } from 'lucide-react';
import { Button } from '../../components/ui';
import { formatDate } from '../../lib/dates';
import { Score } from '../rating/display';
import { RatingEditor } from '../rating/RatingEditor';
import { logEpisodes, setWatchDate } from '../library/actions';
import { ReviewEditor } from '../library/ReviewEditor';
import { countsForProgress, episodesOf, isUnreleased, seasonOverall, watchedEpisodeIds } from '../library/rules';
import { useLibrary } from '../library/store';
import type { Season } from '../library/types';

export function SeasonPanel({ season, open, onToggle, onRemove }: {
  season: Season; open: boolean; onToggle: () => void; onRemove: (entryIds: string[]) => void;
}) {
  const { lib, run, today } = useLibrary();
  const watched = watchedEpisodeIds(lib);
  // Episode yang hilang dari TMDB hanya tampil jika pernah ditonton.
  const episodes = episodesOf(lib, season.id).filter((e) => !e.removedAt || watched.has(e.id));
  const seen = episodes.filter((e) => watched.has(e.id)).length;
  // Tombol massal hanya untuk episode yang jelas sudah tayang.
  const pending = episodes.filter((e) => !e.removedAt && !watched.has(e.id) && e.airDate !== null && !isUnreleased(e, today));
  const panelId = `panel-${season.id}`;

  return (
    <div className="rounded-lg border border-line">
      <h3>
        <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={panelId} className="flex w-full items-center gap-4 px-4 py-4 text-left">
          <span className="display flex-1 text-lg">{season.name}</span>
          <span className="text-sm text-muted">{seen}/{episodes.filter((e) => countsForProgress(e, watched.has(e.id), today)).length} ditonton</span>
          <span className="hidden text-sm sm:inline"><Score value={seasonOverall(lib, season.id)} /></span>
          <ChevronDown size={18} className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </h3>
      {open && (
        <div id={panelId} className="border-t border-line px-4 pb-6">
          {pending.length > 0 && (
            <div className="pt-4">
              <Button onClick={() => run((l, t, now) => logEpisodes(l, pending.map((e) => e.id), t, t, now), `${pending.length} episode ditandai ditonton.`)}>
                Tandai {pending.length} episode yang sudah tayang
              </Button>
            </div>
          )}
          <ul className="divide-y divide-line">
            {episodes.map((episode) => {
              const entries = lib.watchHistory.filter((w) => w.episodeId === episode.id).sort((a, b) => b.watchedOn.localeCompare(a.watchedOn));
              const unreleased = isUnreleased(episode, today);
              return (
                <li key={episode.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                  <label className="flex min-h-10 min-w-0 flex-1 basis-56 items-center gap-3">
                    <input type="checkbox" checked={entries.length > 0} disabled={unreleased}
                      onChange={() => entries.length
                        ? onRemove(entries.map((w) => w.id))
                        : run((l, t, now) => logEpisodes(l, [episode.id], t, t, now))} />
                    <span className="w-6 shrink-0 text-sm tabular-nums text-muted">{episode.episodeNumber}</span>
                    <span className="min-w-0">
                      <span className={`block text-sm ${unreleased ? 'text-muted' : ''}`}>{episode.title}</span>
                      <span className="block text-xs text-muted">
                        {episode.removedAt ? 'Sudah tidak ada di TMDB. ' : ''}{episode.airDate === null ? 'Tanggal tayang tidak diketahui' : `${unreleased ? 'Tayang' : 'Tayang perdana'} ${formatDate(episode.airDate)}`}
                      </span>
                    </span>
                  </label>
                  {entries[0] && (
                    <input type="date" aria-label={`Tanggal tonton ${episode.title}`} max={today} value={entries[0].watchedOn} className="!py-1 text-xs"
                      onChange={(e) => e.target.value && run((l, t) => setWatchDate(l, entries[0].id, e.target.value, t), 'Tanggal diperbarui.')} />
                  )}
                </li>
              );
            })}
          </ul>
          <h4 className="display mb-4 mt-6">Rating {season.name}</h4>
          {season.seasonNumber === 0 && <p className="mb-4 text-sm text-muted">Rating Spesial disimpan, tetapi tidak masuk overall series.</p>}
          <RatingEditor target={{ seasonId: season.id }} />
          <h4 className="display mb-4 mt-8">Catatan {season.name}</h4>
          <ReviewEditor target={{ seasonId: season.id }} />
        </div>
      )}
    </div>
  );
}
