import type { Round } from '@models/round';

import { formatChips } from '@utils/format-chips';

export function describeResult({ prizeChips, stakedChips }: Round): string {
  return prizeChips
    ? `Te llevas ${formatChips(prizeChips)} fichas.`
    : `Pierdes ${formatChips(stakedChips)} fichas.`;
}
