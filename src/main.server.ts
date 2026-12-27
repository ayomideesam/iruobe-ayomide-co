import { APP_BASE_HREF } from '@angular/common';
import { mergeApplicationConfig } from '@angular/core';
import { BootstrapContext, bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { App } from './app/app';
import { appConfig } from './app/app.config';
import { serverRoutes } from './app/app.routes.server';

// Used only while building, to write each page as plain HTML. GitHub Pages runs no server.
const serverConfig = mergeApplicationConfig(appConfig, {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    // The build writes pages to the top of its output folder, not to a sub-folder named after the site.
    { provide: APP_BASE_HREF, useValue: '/' },
  ],
});

export default (context: BootstrapContext) => bootstrapApplication(App, serverConfig, context);
