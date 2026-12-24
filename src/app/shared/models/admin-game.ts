import type { GameDraft } from '@models/game-draft';

export interface AdminGame extends GameDraft {
  kind: string;
  addedAt: string;
}
