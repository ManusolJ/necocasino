import type { Params } from '@angular/router';

import type { LeaderboardQuery } from '@models/leaderboard-query';

export function parseLeaderboardQuery(params: Params): LeaderboardQuery {
  const game = String(params['game'] ?? '') || undefined;

  return { game, by: !game && params['by'] === 'chips' ? 'chips' : 'ratio' };
}
