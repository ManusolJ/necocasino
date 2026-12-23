import type { Params } from '@angular/router';

import type { GameMode } from '@models/game-mode';
import type { GameSort } from '@models/game-sort';
import type { GameQuery } from '@models/game-query';
import type { PlayerCount } from '@models/player-count';

const MODES: readonly GameMode[] = ['single', 'multi'];

const SORTS: readonly GameSort[] = ['name', 'newest', 'liked'];

const PLAYER_COUNTS: readonly PlayerCount[] = ['2', '3-4', '5+'];

export function parseGameQuery(params: Params): GameQuery {
  return {
    q: String(params['q'] ?? '').trim() || undefined,
    mode: MODES.find((known) => known === params['mode']),
    players: PLAYER_COUNTS.find((known) => known === params['players']),
    sort: SORTS.find((known) => known === params['sort']),
    featured: params['featured'] === '1',
    favorites: params['favorites'] === '1',
  };
}
