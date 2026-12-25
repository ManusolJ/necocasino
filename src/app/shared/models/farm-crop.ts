import type { FarmItem } from '@models/farm-item';

export interface FarmCrop {
  item: FarmItem;
  minutes: number;
  minPlots: number;
}
