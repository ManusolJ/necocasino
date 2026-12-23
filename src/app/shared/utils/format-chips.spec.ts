import { formatChips } from './format-chips';

describe('formatChips', () => {
  it('should separate thousands from the first one on', () => {
    expect([999, 1234, 125000].map(formatChips)).toEqual(['999', '1.234', '125.000']);
  });
});
