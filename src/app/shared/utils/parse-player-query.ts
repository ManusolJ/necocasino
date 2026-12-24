import type { Params } from '@angular/router';

import type { PlayerSort } from '@models/player-sort';
import type { PlayerQuery } from '@models/player-query';

const SORTS: readonly PlayerSort[] = ['name', 'chips', 'recent'];

export function parsePlayerQuery(params: Params): PlayerQuery {
  return {
    q: String(params['q'] ?? '').trim() || undefined,
    sort: SORTS.find((known) => known === params['sort']),
  };
}
