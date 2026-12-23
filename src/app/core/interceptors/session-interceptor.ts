import type { HttpInterceptorFn } from '@angular/common/http';

import { tap } from 'rxjs';
import { inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { ME_URL, SessionStore } from '@core/services/session-store';

import { isApiRequest } from '@utils/is-api-request';

export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request) || request.url === ME_URL) {
    return next(request);
  }

  const sessionStore = inject(SessionStore);

  return next(request).pipe(
    tap({
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          sessionStore.end();
        }
      },
    }),
  );
};
