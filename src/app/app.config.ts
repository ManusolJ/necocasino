import type { ApplicationConfig } from '@angular/core';

import { provideBrowserGlobalErrorListeners } from '@angular/core';
import { withInterceptors, provideHttpClient } from '@angular/common/http';
import {
  provideRouter,
  withPreloading,
  PreloadAllModules,
  withInMemoryScrolling,
  withComponentInputBinding,
} from '@angular/router';

import { apiInterceptor } from '@core/interceptors/api-interceptor';
import { csrfInterceptor } from '@core/interceptors/csrf-interceptor';
import { sessionInterceptor } from '@core/interceptors/session-interceptor';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withPreloading(PreloadAllModules),
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    provideHttpClient(withInterceptors([apiInterceptor, csrfInterceptor, sessionInterceptor])),
  ],
};
