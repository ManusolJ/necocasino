import type { FarmCrop } from '@models/farm-crop';
import type { FarmPlot } from '@models/farm-plot';
import type { FarmStock } from '@models/farm-stock';
import type { FarmVisit } from '@models/farm-visit';
import type { FarmMarket } from '@models/farm-market';
import type { FarmRecipe } from '@models/farm-recipe';
import type { FarmExpansion } from '@models/farm-expansion';

export interface Farm {
  now: string;
  friday: boolean;
  plots: FarmPlot[];
  crops: FarmCrop[];
  items: FarmStock[];
  recipes: FarmRecipe[];
  expansion: FarmExpansion | null;
  buildingEndsAt: string | null;
  visit: FarmVisit;
  market: FarmMarket;
}
