const WHOLE_NUMBER = /^(\d+|\d{1,3}(\.\d{3})+)$/;

export function parseWholeNumber(text: string): number | null {
  const trimmed = text.trim();

  if (!WHOLE_NUMBER.test(trimmed)) {
    return null;
  }

  return Number(trimmed.replaceAll('.', ''));
}
