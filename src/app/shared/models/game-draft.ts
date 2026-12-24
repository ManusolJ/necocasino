import type { GameRisk } from '@models/game-risk';
import type { GameType } from '@models/game-type';
import type { PlayerRange } from '@models/player-range';

export interface GameDraft {
  name: string;
  shortDescription: string;
  description: string;
  type: GameType;
  risk: GameRisk;
  players: PlayerRange;
  minEntryChips: number;
  maxEntryChips: number;
  featured: boolean;
  hidden: boolean;
}
