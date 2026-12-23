import type { CanActivateFn } from '@angular/router';
import type { HttpErrorResponse } from '@angular/common/http';

import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { of, map, catchError } from 'rxjs';

import { SessionStore } from '@core/services/session-store';

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  const sessionStore = inject(SessionStore);

  if (sessionStore.me()) {
    return true;
  }

  return sessionStore.load().pipe(
    map(() => true),
    catchError((error: HttpErrorResponse) =>
      of(error.status === 401 ? router.parseUrl('/auth') : true),
    ),
  );
};
