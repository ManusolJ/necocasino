import type { GameRisk } from '@models/game-risk';
import type { GameType } from '@models/game-type';

export interface GameForm {
  name: string;
  shortDescription: string;
  description: string;
  type: GameType;
  risk: GameRisk;
  minPlayers: string;
  maxPlayers: string;
  minEntryChips: string;
  maxEntryChips: string;
  featured: boolean;
  hidden: boolean;
}
