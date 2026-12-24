import type { LedgerEntry } from '@models/ledger-entry';

export interface DailyGiftState {
  sending: boolean;
  lost: boolean;
  receipt: LedgerEntry | null;
  refusal: string | null;
}
