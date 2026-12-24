import type { Standing } from '@models/standing';

export interface OwnStanding extends Standing {
  rank: number | null;
}
