import { Component } from '@angular/core';
import { describePage } from '../../core/describe-page';

/** GitHub Pages shows this at every unknown address, so its links must be absolute. */
@Component({
  selector: 'app-not-found',
  templateUrl: './not-found.html',
})
export class NotFoundPage {
  constructor() {
    describePage({ title: 'Page not found · Iruobe Ayomide Co.', robots: 'noindex' });
  }
}
