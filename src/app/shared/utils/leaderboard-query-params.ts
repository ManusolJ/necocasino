import type { LeaderboardQuery } from '@models/leaderboard-query';

export function leaderboardQueryParams({ by, game }: LeaderboardQuery): Record<string, string> {
  if (game) {
    return { game };
  }

  return by === 'chips' ? { by } : {};
}
