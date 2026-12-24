import type { AdminActionKind } from '@models/admin-action-kind';

export interface AdminAction {
  id: number;
  kind: AdminActionKind;
  adminId: string;
  adminName: string | null;
  chipsDelta: number;
  pointsDelta: number;
  reason: string;
  createdAt: string;
}
