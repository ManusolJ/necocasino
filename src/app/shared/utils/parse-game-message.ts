import type { GameMessage } from '@models/game-message';

import { PROTOCOL_VERSION } from '@constants/protocol-version';

const PLAIN_TYPES: readonly string[] = ['ready', 'failed', 'revealed'];

export function parseGameMessage(data: unknown): GameMessage | null {
  if (typeof data !== 'string') {
    return null;
  }

  try {
    const message = JSON.parse(data);

    return message?.v === PROTOCOL_VERSION && isWellFormed(message) ? message : null;
  } catch {
    return null;
  }
}

function isWellFormed(message: Record<string, unknown>): boolean {
  const { seq, type, roundId, requestId, entryChips } = message;

  switch (type) {
    case 'open':
      return typeof requestId === 'string' && Number.isSafeInteger(entryChips);
    case 'act':
      return (
        typeof requestId === 'string' && Number.isSafeInteger(roundId) && Number.isSafeInteger(seq)
      );
    default:
      return PLAIN_TYPES.includes(String(type));
  }
}
