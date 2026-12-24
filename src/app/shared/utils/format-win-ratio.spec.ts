import { formatWinRatio } from './format-win-ratio';

describe('formatWinRatio', () => {
  it('should say all or nothing only when it is true', () => {
    const ratios = [
      [31, 19],
      [5, 0],
      [0, 5],
      [999, 1],
      [1, 999],
    ].map(([wins, losses]) => formatWinRatio(wins, losses).replace(/\s/, ' '));

    expect(ratios).toEqual(['62 %', '100 %', '0 %', '99 %', '1 %']);
  });
});
