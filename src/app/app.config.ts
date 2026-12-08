import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

import { API_BASE_URL, DEFAULT_API_BASE_URL } from '@core/config/api.config';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // No interceptors yet: the auth interceptor arrives in Phase 2.
    provideHttpClient(withInterceptors([])),
    // Mock API base URL (imported through the @core alias).
    { provide: API_BASE_URL, useValue: DEFAULT_API_BASE_URL },
  ],
};
