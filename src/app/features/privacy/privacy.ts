import { Component } from '@angular/core';
import { describePage } from '../../core/describe-page';

@Component({
  selector: 'app-privacy',
  templateUrl: './privacy.html',
})
export class PrivacyPage {
  constructor() {
    describePage({
      title: 'Privacy notice · Iruobe Ayomide Co.',
      description: 'How Iruobe Ayomide Co. handles the information you share with us.',
      canonicalPath: 'privacy.html',
    });
  }
}
