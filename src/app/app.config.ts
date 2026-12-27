import { APP_BASE_HREF } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration, withNoIncrementalHydration } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Stands in for the <base> tag, which index.html leaves out on purpose.
    { provide: APP_BASE_HREF, useValue: '/iruobe-ayomide-co/' },
    provideRouter(routes),
    provideHttpClient(),
    // Incremental hydration is on by default and brings event replay with it. Before Angular starts, the enquiry
    // form posts natively, so replaying that submit would send the same enquiry twice.
    provideClientHydration(withNoIncrementalHydration()),
  ],
};
