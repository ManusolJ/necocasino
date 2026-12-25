import type { Farm } from '@models/farm';
import type { FarmItem } from '@models/farm-item';

export interface FarmResponse {
  farm: Farm;
  chips: number;
  chipsDelta: number;
  gained: { item: FarmItem; amount: number }[];
  doubled: number[];
}
