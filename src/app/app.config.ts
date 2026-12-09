import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, TitleStrategy } from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { provideStore } from '@ngrx/store';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { restoreSession } from '@core/auth/session-restore.initializer';
import { provideAppDirectionality } from '@core/i18n/app-directionality';
import { LanguageService } from '@core/i18n/language.service';
import { authInterceptor } from '@core/http/auth.interceptor';
import { TranslatedTitleStrategy } from '@core/layout/translated-title.strategy';
import { ThemeService } from '@core/theme/theme.service';
import { authEffects, authFeature } from '@features/auth/data-access/store';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideStore({ [authFeature.name]: authFeature.reducer }),
    provideEffects(authEffects),
    { provide: TitleStrategy, useClass: TranslatedTitleStrategy },
    provideTranslateService({
      loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json', failOnError: true }),
      fallbackLang: 'en',
    }),
    provideAppDirectionality(),
    provideAppInitializer(() => inject(LanguageService).init()),
    provideAppInitializer(() => {
      inject(ThemeService);
    }),
    provideAppInitializer(() => restoreSession()),
  ],
};
