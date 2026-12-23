import type { Wallet } from '@models/wallet';

export interface ExchangeRefusal {
  code: string | null;
  points: number;
  wallet: Wallet | null;
}
