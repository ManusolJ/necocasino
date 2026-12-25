import type { FarmItem } from '@models/farm-item';

export interface FarmPlot {
  plot: number;
  crop: FarmItem | null;
  plantedAt: string | null;
  readyAt: string | null;
}
