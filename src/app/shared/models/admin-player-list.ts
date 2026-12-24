import type { AdminPlayerSummary } from '@models/admin-player-summary';

export interface AdminPlayerList {
  players: AdminPlayerSummary[];
  total: number;
}
