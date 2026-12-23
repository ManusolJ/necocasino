import type { LedgerEntry } from '@models/ledger-entry';

export interface HistoryPage {
  entries: LedgerEntry[];
  nextBefore: number | null;
}
