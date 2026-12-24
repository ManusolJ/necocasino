import type { AdjustmentDirection } from '@models/adjustment-direction';

export interface AdjustmentForm {
  direction: AdjustmentDirection;
  chips: string;
  points: string;
  reason: string;
}
