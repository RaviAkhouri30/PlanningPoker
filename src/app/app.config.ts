import { type ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { provideBackend } from '@core/config/provide-backend';
import { PageHeadService } from '@shared/services/page-head.service';
import { routes } from './app.routes';

/** Application-wide providers. */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
    ),
    provideBackend(),
    // Titles, canonical links and robots tags per page, in one place the router calls.
    { provide: TitleStrategy, useExisting: PageHeadService },
  ],
};
