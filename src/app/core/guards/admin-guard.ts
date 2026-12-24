import type { CanActivateFn } from '@angular/router';

import { inject } from '@angular/core';
import { Router } from '@angular/router';

import { SessionStore } from '@core/services/session-store';

export const adminGuard: CanActivateFn = () => {
  const me = inject(SessionStore).me();

  return !me || me.admin || inject(Router).parseUrl('/home');
};
