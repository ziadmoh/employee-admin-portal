import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { provideAppDirectionality } from '@core/i18n/app-directionality';
import { LanguageService } from '@core/i18n/language.service';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // No interceptors yet: the auth interceptor arrives in Phase 2.
    provideHttpClient(withInterceptors([])),
    // Translation loader; the language is selected by LanguageService.
    provideTranslateService({
      loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json', failOnError: true }),
      fallbackLang: 'en',
    }),
    // Root Directionality for overlays (dialog, snackbar); updated by LanguageService.
    provideAppDirectionality(),
    // Waits for the first translation file before the first render.
    provideAppInitializer(() => inject(LanguageService).init()),
  ],
};
