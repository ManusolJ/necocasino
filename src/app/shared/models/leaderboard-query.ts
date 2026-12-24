import type { LeaderboardOrder } from '@models/leaderboard-order';

export interface LeaderboardQuery {
  game?: string;
  by: LeaderboardOrder;
}
