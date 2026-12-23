import { formatChips, formatDelta } from './format-chips';

describe('formatChips', () => {
  it('should separate thousands from the first one on', () => {
    expect([999, 1234, 125000].map(formatChips)).toEqual(['999', '1.234', '125.000']);
  });
});

describe('formatDelta', () => {
  it('should sign everything but zero', () => {
    expect([5000, -50, 0].map(formatDelta)).toEqual(['+5.000', '-50', '0']);
  });
});
