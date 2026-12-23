import type { HttpInterceptorFn } from '@angular/common/http';

import { isApiRequest } from '@utils/is-api-request';

const TIMEOUT_MS = 10_000;

export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request)) {
    return next(request);
  }

  return next(request.clone({ withCredentials: true, timeout: TIMEOUT_MS }));
};
