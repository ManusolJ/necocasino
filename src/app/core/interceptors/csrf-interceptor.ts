import type { HttpInterceptorFn } from '@angular/common/http';

import { inject } from '@angular/core';
import { switchMap, catchError, throwError } from 'rxjs';

import { CsrfStore } from '@core/services/csrf-store';

import { apiErrorCode } from '@utils/api-error-code';
import { isApiRequest } from '@utils/is-api-request';

const READ_METHODS: readonly string[] = ['GET', 'HEAD', 'OPTIONS'];

export const csrfInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request) || READ_METHODS.includes(request.method)) {
    return next(request);
  }

  const csrfStore = inject(CsrfStore);

  const send = () =>
    csrfStore
      .read()
      .pipe(
        switchMap(({ headerName, token }) =>
          next(request.clone({ setHeaders: { [headerName]: token } })),
        ),
      );

  return send().pipe(
    catchError((error: unknown) => {
      if (apiErrorCode(error) !== 'csrf_invalid') {
        return throwError(() => error);
      }

      csrfStore.forget();

      return send();
    }),
  );
};
