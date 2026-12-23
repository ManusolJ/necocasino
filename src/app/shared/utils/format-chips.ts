const FORMATTER = new Intl.NumberFormat('es-ES', { useGrouping: true });

export function formatChips(amount: number): string {
  return FORMATTER.format(amount);
}
