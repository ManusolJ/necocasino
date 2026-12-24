import type { PlayerSort } from '@models/player-sort';

export interface PlayerQuery {
  q?: string;
  sort?: PlayerSort;
}
