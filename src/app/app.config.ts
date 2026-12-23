import type { ApplicationConfig } from '@angular/core';

import { provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { withInterceptors, provideHttpClient } from '@angular/common/http';

import { apiInterceptor } from '@core/interceptors/api-interceptor';
import { csrfInterceptor } from '@core/interceptors/csrf-interceptor';
import { sessionInterceptor } from '@core/interceptors/session-interceptor';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([apiInterceptor, csrfInterceptor, sessionInterceptor])),
  ],
};
