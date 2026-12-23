import type { Palette } from '@models/palette';

import { toHexColor } from '@utils/to-hex-color';

const TOKENS: readonly string[] = [
  'bg',
  'felt',
  'line',
  'muted',
  'accent',
  'danger',
  'content',
  'success',
  'surface',
];

export function readPalette(root: HTMLElement): Palette {
  const styles = getComputedStyle(root);

  return Object.fromEntries(
    TOKENS.map((token) => [token, toHexColor(styles.getPropertyValue(`--color-${token}`).trim())]),
  );
}
