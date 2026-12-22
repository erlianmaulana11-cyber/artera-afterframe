import type { SeriesStatus } from '../library/types';

export const STATUS_LABEL: Record<SeriesStatus, string> = {
  plan_to_watch: 'Plan to Watch',
  watching: 'Watching',
  completed: 'Completed',
  on_hold: 'On Hold',
  dropped: 'Dropped',
};
