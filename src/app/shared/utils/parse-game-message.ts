import type { GameMessage } from '@models/game-message';

import { PROTOCOL_VERSION } from '@constants/protocol-version';

const TYPES: readonly string[] = ['ready', 'failed', 'open', 'act', 'revealed'];

export function parseGameMessage(data: unknown): GameMessage | null {
  if (typeof data !== 'string') {
    return null;
  }

  try {
    const message = JSON.parse(data);

    return message?.v === PROTOCOL_VERSION && TYPES.includes(message.type) ? message : null;
  } catch {
    return null;
  }
}
