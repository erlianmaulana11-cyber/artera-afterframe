import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchSeries, isSample, USES_TMDB } from '../library/source';
import { useLibrary } from '../library/store';
import type { Series } from '../library/types';
import { syncSeries } from './sync';

const DAY = 24 * 60 * 60 * 1000;

/** Sinkronisasi saat detail dibuka setelah 24 jam, atau lewat tombol Perbarui. */
export function useSync(series: Series | undefined) {
  const { run } = useLibrary();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tried = useRef(new Set<string>());
  const available = Boolean(series) && USES_TMDB && !isSample(series!);

  const sync = useCallback(async (id: string, tmdbId: number, manual: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const fresh = await fetchSeries(tmdbId);
      run((l) => syncSeries(l, id, fresh), manual ? 'Data series diperbarui.' : undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sinkronisasi gagal.');
    } finally {
      setBusy(false);
    }
  }, [run]);

  useEffect(() => {
    if (!series || !available || tried.current.has(series.id)) return;
    if (series.lastSyncedAt && Date.now() - Date.parse(series.lastSyncedAt) < DAY) return;
    tried.current.add(series.id);
    void sync(series.id, series.tmdbId, false);
  }, [series, available, sync]);

  return { available, busy, error, refresh: () => series && sync(series.id, series.tmdbId, true) };
}
