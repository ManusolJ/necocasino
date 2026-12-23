import type { LedgerEntry } from '@models/ledger-entry';
import type { ExchangeAttempt } from '@models/exchange-attempt';
import type { ExchangeRefusal } from '@models/exchange-refusal';

export interface ExchangeState {
  sending: ExchangeAttempt | null;
  lost: readonly ExchangeAttempt[];
  receipt: LedgerEntry | null;
  refusal: ExchangeRefusal | null;
}
