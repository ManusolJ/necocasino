import type { GameType } from '@models/game-type';
import type { GameSummary } from '@models/game-summary';

export interface GameDetail extends GameSummary {
  type: GameType;
  description: string;
  minEntryChips: number;
  maxEntryChips: number;
  rules: unknown;
}
