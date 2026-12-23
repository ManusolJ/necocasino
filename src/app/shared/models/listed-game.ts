import type { GameSummary } from '@models/game-summary';

export interface ListedGame extends GameSummary {
  requestedAt: number;
}
