const DAY_MS = 86_400_000;

const TIME = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });

const DAY = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });

const DAY_AND_YEAR = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function formatTime(instant: string): string {
  return TIME.format(new Date(instant));
}

export function formatMoment(instant: string, now: Date): string {
  return `${formatDay(instant, now)}, ${formatTime(instant)}`;
}

export function formatDay(instant: string, now: Date): string {
  const date = new Date(instant);
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);

  if (daysAgo === 0) {
    return 'Hoy';
  }

  if (daysAgo === 1) {
    return 'Ayer';
  }

  return (date.getFullYear() === now.getFullYear() ? DAY : DAY_AND_YEAR).format(date);
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}
