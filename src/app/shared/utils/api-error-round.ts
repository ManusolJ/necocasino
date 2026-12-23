import { HttpErrorResponse } from '@angular/common/http';

import type { Round } from '@models/round';
import type { ApiError } from '@models/api-error';

export function apiErrorRound(error: unknown): Round | undefined {
  if (!(error instanceof HttpErrorResponse)) {
    return undefined;
  }

  const body = error.error as Partial<ApiError> | null;

  return body?.round;
}
