import type { AdminGame } from '@models/admin-game';

export interface AdminGameList {
  games: AdminGame[];
  missing: string[];
}
