const MISSING_CHUNK = /dynamically imported module|importing a module script|JavaScript MIME type/i;

export function isMissingChunk(error: unknown): boolean {
  return error instanceof TypeError && MISSING_CHUNK.test(error.message);
}
