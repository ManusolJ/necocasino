import type { ErrorReport } from '@models/error-report';

const LONGEST_MESSAGE = 1_000;
const LONGEST_STACK = 5_000;

const QUERY = /\?[^\s:)]*/g;

export function toErrorReport(error: unknown, path: string): ErrorReport {
  const { name, stack, message } = (error ?? {}) as Partial<Error>;

  return {
    path,
    name: String(name ?? 'Unknown'),
    stack: clean(stack ?? '', LONGEST_STACK),
    message: clean(message ?? String(error), LONGEST_MESSAGE),
  };
}

function clean(text: string, limit: number): string {
  return String(text).replace(QUERY, '').slice(0, limit);
}
