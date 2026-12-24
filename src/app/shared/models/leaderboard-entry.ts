import type { Standing } from '@models/standing';

export interface LeaderboardEntry extends Standing {
  rank: number;
  displayName: string;
  avatarUrl: string;
  me: boolean;
}
