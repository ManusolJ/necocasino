import type { AdminAction } from '@models/admin-action';

import { formatDelta } from '@utils/format-chips';
import { describeAmounts } from '@utils/describe-amounts';

export function describeAdminAction({ kind, chipsDelta, pointsDelta }: AdminAction): string {
  switch (kind) {
    case 'adjustment':
      return `Ajuste: ${describeAmounts(chipsDelta, pointsDelta, formatDelta)}`;
    case 'block':
      return 'Bloqueo';
    case 'unblock':
      return 'Desbloqueo';
  }
}
