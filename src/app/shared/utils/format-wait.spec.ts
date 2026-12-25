import { formatWait } from './format-wait';

describe('formatWait', () => {
  it.each([
    [-5, '0 s'],
    [400, '1 s'],
    [59_000, '59 s'],
    [60_000, '1 min'],
    [61_000, '2 min'],
    [3_600_000, '1 h'],
    [3_600_001, '1 h 1 min'],
    [12_300_000, '3 h 25 min'],
  ])('should write %i ms as %s', (ms, expected) => {
    expect(formatWait(ms)).toBe(expected);
  });
});
