import type { GameMode } from '@models/game-mode';
import type { GameSort } from '@models/game-sort';
import type { PlayerCount } from '@models/player-count';

export interface GameQuery {
  q?: string;
  mode?: GameMode;
  players?: PlayerCount;
  sort?: GameSort;
  limit?: number;
  featured?: boolean;
  favorites?: boolean;
}
