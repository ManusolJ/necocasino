import type { PlayerQuery } from '@models/player-query';

export function playerQueryParams({ q, sort }: PlayerQuery): Record<string, string> {
  return { ...(q && { q }), ...(sort && { sort }) };
}
