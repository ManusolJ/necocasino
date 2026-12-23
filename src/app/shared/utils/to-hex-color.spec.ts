import { toHexColor } from './to-hex-color';

describe('toHexColor', () => {
  it.each([
    ['rgb(255 255 255 / 0.08)', '#ffffff14'],
    ['rgba(0, 0, 0, 0.08)', '#00000014'],
    ['rgb(92, 26, 36)', '#5c1a24ff'],
    ['#ffffff14', '#ffffff14'],
  ])('should write %s as %s', (color, hex) => {
    expect(toHexColor(color)).toBe(hex);
  });
});
