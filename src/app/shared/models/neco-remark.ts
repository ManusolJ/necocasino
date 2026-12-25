import type { NecoPose } from '@models/neco-pose';
import type { FarmSound } from '@models/farm-sound';

export interface NecoRemark {
  line: string;
  pose: NecoPose;
  sound?: FarmSound;
}
