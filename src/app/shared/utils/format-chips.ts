const AMOUNT = new Intl.NumberFormat('es-ES', { useGrouping: true });

const DELTA = new Intl.NumberFormat('es-ES', { useGrouping: true, signDisplay: 'exceptZero' });

export function formatChips(amount: number): string {
  return AMOUNT.format(amount);
}

export function formatDelta(amount: number): string {
  return DELTA.format(amount);
}
