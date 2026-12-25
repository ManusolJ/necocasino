import type { NecoPose } from '@models/neco-pose';
import type { NecoAnimation } from '@models/neco-animation';

export const NECO_ANIMATIONS: Record<NecoPose, NecoAnimation> = {
  idle: { frames: 5, fps: 6, loops: true },
  sleep: { frames: 10, fps: 6, loops: true },
  impatient: { frames: 3, fps: 2, loops: true },
  shrug: { frames: 4, fps: 4, loops: true },
  phone: { frames: 10, fps: 3, loops: true },
  dance: { frames: 16, fps: 12, loops: true },
  laugh: { frames: 4, fps: 7, loops: true },
  cheer: { frames: 2, fps: 8, loops: true },
  wave: { frames: 6, fps: 5, loops: false },
  shock: { frames: 4, fps: 10, loops: true },
  glare: { frames: 1, fps: 1, loops: true },
  'break-apart': { frames: 15, fps: 10, loops: false },
  hospital: { frames: 4, fps: 3, loops: true },
  cat: { frames: 10, fps: 12, loops: true },
  crab: { frames: 2, fps: 3, loops: true },
};
