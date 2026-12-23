import type { RoundState } from '@models/round-state';

export interface Round {
  id: number;
  game: string;
  state: RoundState;
  seq: number;
  stakedChips: number;
  prizeChips: number | null;
  view: unknown;
  openedAt: string;
  expiresAt: string;
  settledAt: string | null;
}
