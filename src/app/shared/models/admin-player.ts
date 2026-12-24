import type { Wallet } from '@models/wallet';
import type { AdminAction } from '@models/admin-action';
import type { AdminOpenRound } from '@models/admin-open-round';

export interface AdminPlayer {
  id: string;
  displayName: string;
  avatarUrl: string;
  admin: boolean;
  blocked: boolean;
  createdAt: string;
  lastLoginAt: string;
  wallet: Wallet;
  openRounds: AdminOpenRound[];
  actions: AdminAction[];
}
