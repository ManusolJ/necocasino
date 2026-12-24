import type { Round } from '@models/round';

import { describeResult } from './describe-result';

describe('describeResult', () => {
  it.each([
    [195, 'Te llevas 195 fichas.'],
    [100, 'Recuperas 100 fichas.'],
    [40, 'Pierdes 60 fichas.'],
    [0, 'Pierdes 100 fichas.'],
  ])('should tell a prize of %i for 100 chips as it is', (prizeChips, text) => {
    expect(describeResult({ prizeChips, stakedChips: 100 } as Round)).toBe(text);
  });
});
