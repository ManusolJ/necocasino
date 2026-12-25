import type { FarmItem } from '@models/farm-item';

export interface ItemOrder {
  item: FarmItem;
  amount: number;
}
