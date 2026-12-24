const PERCENT = new Intl.NumberFormat('es-ES', { style: 'percent' });

const LOWEST = 0.01;
const HIGHEST = 0.99;

export function formatWinRatio(wins: number, losses: number): string {
  const ratio = wins / (wins + losses);

  return PERCENT.format(wins && losses ? Math.min(Math.max(ratio, LOWEST), HIGHEST) : ratio);
}
