import { HttpErrorResponse } from '@angular/common/http';

import type { ApiError } from '@models/api-error';

export function apiErrorCode(error: unknown): string | null {
  if (!(error instanceof HttpErrorResponse)) {
    return null;
  }

  const body = error.error as Partial<ApiError> | null;

  return body?.error?.code ?? null;
}
