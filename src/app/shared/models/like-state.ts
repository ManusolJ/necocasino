import type { GameLike } from '@models/game-like';

export interface LikeState {
  sending: boolean;
  failed: boolean;
  answer: GameLike | null;
  answeredAt: number;
}
