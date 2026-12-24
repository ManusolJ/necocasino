import type { Round } from '@models/round';

import { formatChips } from '@utils/format-chips';

export function describeResult({ prizeChips, stakedChips }: Round): string {
  const prize = prizeChips ?? 0;

  if (prize > stakedChips) {
    return `Te llevas ${formatChips(prize)} fichas.`;
  }

  return prize === stakedChips
    ? `Recuperas ${formatChips(prize)} fichas.`
    : `Pierdes ${formatChips(stakedChips - prize)} fichas.`;
}
