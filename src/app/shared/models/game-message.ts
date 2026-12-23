import type { ActMessage } from '@models/act-message';
import type { OpenMessage } from '@models/open-message';

export type GameMessage =
  | OpenMessage
  | ActMessage
  | { type: 'ready' }
  | { type: 'failed' }
  | { type: 'revealed'; requestId: string };
