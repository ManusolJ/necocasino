import type { GameRisk } from '@models/game-risk';

export const RISK_LABELS: Record<GameRisk, string> = {
  low: 'Riesgo bajo',
  high: 'Riesgo alto',
  medium: 'Riesgo medio',
  variable: 'Riesgo variable',
};
