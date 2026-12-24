import { parseWholeNumber } from './parse-whole-number';

describe('parseWholeNumber', () => {
  it.each([
    ['50', 50],
    [' 50 ', 50],
    ['1.000', 1000],
    ['1.250.000', 1250000],
  ])('should read %o as %i', (text, points) => {
    expect(parseWholeNumber(text)).toBe(points);
  });

  it.each(['', '1.5', '1,5', '10.00', '-5', '5e3', 'abc'])('should not guess at %o', (text) => {
    expect(parseWholeNumber(text)).toBeNull();
  });
});
