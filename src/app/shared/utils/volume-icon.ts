import { lucideVolume1, lucideVolume2, lucideVolumeX } from '@ng-icons/lucide';

export function volumeIcon(level: number): string {
  if (level === 0) {
    return lucideVolumeX;
  }

  return level < 50 ? lucideVolume1 : lucideVolume2;
}
