import { HttpErrorResponse } from '@angular/common/http';

export function isRefusal(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500;
}
