import type { FarmItem } from '@models/farm-item';

export interface FarmRecipe {
  item: FarmItem;
  ingredients: FarmItem[];
}
