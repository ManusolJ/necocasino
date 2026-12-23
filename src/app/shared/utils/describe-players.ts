import type { PlayerRange } from '@models/player-range';

export function describePlayers({ min, max }: PlayerRange): string {
  if (min === max) {
    return `${min} ${min === 1 ? 'jugador' : 'jugadores'}`;
  }

  return `${min}-${max} jugadores`;
}
