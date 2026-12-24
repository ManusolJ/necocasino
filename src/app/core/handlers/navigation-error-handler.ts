import type { NavigationError } from '@angular/router';

import { inject } from '@angular/core';

import { NavigationStore } from '@core/services/navigation-store';

export const navigationErrorHandler = (error: NavigationError): void =>
  inject(NavigationStore).recover(error);
