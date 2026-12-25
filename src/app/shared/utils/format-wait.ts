const SECOND_MS = 1_000;
const MINUTE_S = 60;
const HOUR_MIN = 60;

export function formatWait(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / SECOND_MS));

  if (seconds < MINUTE_S) {
    return `${seconds} s`;
  }

  const minutes = Math.ceil(seconds / MINUTE_S);
  const hours = Math.floor(minutes / HOUR_MIN);
  const rest = minutes % HOUR_MIN;

  return [hours > 0 ? `${hours} h` : '', rest > 0 ? `${rest} min` : ''].filter(Boolean).join(' ');
}
