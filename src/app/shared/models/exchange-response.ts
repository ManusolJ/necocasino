import type { Wallet } from '@models/wallet';
import type { LedgerEntry } from '@models/ledger-entry';

export interface ExchangeResponse {
  wallet: Wallet;
  entry: LedgerEntry;
}
