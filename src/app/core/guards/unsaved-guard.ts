import type { CanDeactivateFn } from '@angular/router';

import { inject } from '@angular/core';

import { SessionStore } from '@core/services/session-store';

import type { UnsavedPage } from '@models/unsaved-page';

const WARNING = 'Hay cambios sin guardar. ¿Quieres salir y perderlos?';

export const unsavedGuard: CanDeactivateFn<UnsavedPage> = (page) =>
  !inject(SessionStore).me() || !page.unsaved() || confirm(WARNING);
