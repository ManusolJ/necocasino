import type { Farm } from '@models/farm';

export interface KnownFarm extends Farm {
  clockSkewMs: number;
}
