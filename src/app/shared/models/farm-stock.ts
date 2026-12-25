import type { FarmItem } from '@models/farm-item';

export interface FarmStock {
  item: FarmItem;
  amount: number;
  chips: number;
}
