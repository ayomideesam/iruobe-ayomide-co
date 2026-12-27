import { Component } from '@angular/core';
import { whatsAppUrl } from '../../core/contact';
import { describePage } from '../../core/describe-page';
import { WhatsAppIcon } from '../../shared/whatsapp-icon';
import { EnquiryForm } from './enquiry-form';
import { HeroArt } from './hero-art';
import { SiteHeader } from './site-header';

@Component({
  selector: 'app-home',
  imports: [SiteHeader, HeroArt, EnquiryForm, WhatsAppIcon],
  templateUrl: './home.html',
})
export class HomePage {
  protected readonly year = new Date().getFullYear();
  protected readonly generalChat = whatsAppUrl("Hello Iruobe Ayomide Co., I'm contacting you from your website.");
  protected readonly supplierChat = whatsAppUrl(
    "Hello Iruobe Ayomide Co., I'm contacting you from your website about supplying your business.",
  );

  constructor() {
    describePage({
      title: 'Iruobe Ayomide Co. · Wholesale & Retail',
      description:
        "Iruobe Ayomide Co. is an independent online retailer preparing to sell new, brand-name consumer goods to shoppers in the United States through Amazon's fulfilment network. Brands and distributors: become a supplier.",
      canonicalPath: '',
      share: {
        title: 'Iruobe Ayomide Co. · Wholesale & Retail',
        description: 'Genuine products, carefully sourced and delivered fast.',
      },
    });
  }
}
