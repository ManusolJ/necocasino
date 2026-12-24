const MAX_LENGTH = 200;

export function checkReason(reason: string): { kind: string; message: string } | undefined {
  const { length } = reason.trim();

  if (length === 0) {
    return { kind: 'blank', message: 'Escribe el motivo.' };
  }

  return length > MAX_LENGTH
    ? { kind: 'long', message: `Tiene ${length} caracteres y el máximo es ${MAX_LENGTH}.` }
    : undefined;
}
