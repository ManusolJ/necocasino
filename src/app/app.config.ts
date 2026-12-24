import type { ApplicationConfig } from '@angular/core';

import { withInterceptors, provideHttpClient } from '@angular/common/http';
import { ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideRouter,
  withPreloading,
  PreloadAllModules,
  withInMemoryScrolling,
  withComponentInputBinding,
  withNavigationErrorHandler,
} from '@angular/router';

import { ErrorReporter } from '@core/handlers/error-reporter';
import { apiInterceptor } from '@core/interceptors/api-interceptor';
import { csrfInterceptor } from '@core/interceptors/csrf-interceptor';
import { sessionInterceptor } from '@core/interceptors/session-interceptor';
import { navigationErrorHandler } from '@core/handlers/navigation-error-handler';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useExisting: ErrorReporter },
    provideRouter(
      routes,
      withPreloading(PreloadAllModules),
      withComponentInputBinding(),
      withNavigationErrorHandler(navigationErrorHandler),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    provideHttpClient(withInterceptors([apiInterceptor, csrfInterceptor, sessionInterceptor])),
  ],
};
