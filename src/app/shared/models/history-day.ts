import type { LedgerEntry } from '@models/ledger-entry';

export interface HistoryDay {
  name: string;
  entries: LedgerEntry[];
}
