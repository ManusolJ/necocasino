import type { LedgerKind } from '@models/ledger-kind';

export interface LedgerEntry {
  id: number;
  kind: LedgerKind;
  chipsDelta: number;
  pointsDelta: number;
  roundId: number | null;
  game: string | null;
  gameName: string | null;
  createdAt: string;
}
