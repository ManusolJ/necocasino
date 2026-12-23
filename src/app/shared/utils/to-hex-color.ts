const FULL_CHANNEL = 255;

export function toHexColor(color: string): string {
  if (!color.startsWith('rgb')) {
    return color;
  }

  const [red, green, blue, alpha = '1'] = color.match(/[\d.]+/g) ?? [];
  const channels = [red, green, blue, Number(alpha) * FULL_CHANNEL];

  return `#${channels
    .map((channel) => Math.round(Number(channel)).toString(16).padStart(2, '0'))
    .join('')}`;
}
