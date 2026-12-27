import { Routes } from '@angular/router';
import { HomePage } from './features/home/home';

// The paths are the public addresses, so they keep their .html endings.
// Pages link to each other with plain hrefs: each one is its own file with its own security policy.
export const routes: Routes = [
  { path: '', pathMatch: 'full', component: HomePage },
  { path: 'privacy.html', loadComponent: () => import('./features/privacy/privacy').then((m) => m.PrivacyPage) },
  { path: '404.html', loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFoundPage) },
  // Only the home page runs scripts, so any other address here is that same file, e.g. /index.html?utm_source=x.
  // Unknown addresses never reach this: GitHub Pages answers them with 404.html.
  { path: '**', component: HomePage },
];
