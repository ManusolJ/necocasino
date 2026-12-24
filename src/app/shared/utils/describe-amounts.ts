import { formatChips } from '@utils/format-chips';

export function describeAmounts(
  chips: number,
  points: number,
  format: (amount: number) => string = formatChips,
): string {
  const amounts = [];

  if (chips !== 0) {
    amounts.push(`${format(chips)} ${Math.abs(chips) === 1 ? 'ficha' : 'fichas'}`);
  }

  if (points !== 0) {
    amounts.push(`${format(points)} ${Math.abs(points) === 1 ? 'punto' : 'puntos'}`);
  }

  return amounts.join(' y ');
}
