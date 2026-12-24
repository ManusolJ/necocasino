import type { OwnStanding } from '@models/own-standing';
import type { LeaderboardEntry } from '@models/leaderboard-entry';

export interface Leaderboard {
  resetsAt: string;
  minRounds: number;
  entries: LeaderboardEntry[];
  me: OwnStanding | null;
}
