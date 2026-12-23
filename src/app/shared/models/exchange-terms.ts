import type { CashOutWindow } from '@models/cash-out-window';

export interface ExchangeTerms {
  buyChipsPerPoint: number;
  cashOutChipsPerPoint: number;
  excluded: boolean;
  cashOut: CashOutWindow;
}
