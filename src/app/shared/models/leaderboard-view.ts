import type { Leaderboard } from '@models/leaderboard';
import type { LeaderboardQuery } from '@models/leaderboard-query';

export interface LeaderboardView {
  board: Leaderboard;
  query: LeaderboardQuery;
}
