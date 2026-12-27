import { Component } from '@angular/core';

@Component({
  selector: 'svg[appWhatsAppIcon]',
  template: `
    <svg:path class="wa-ring" d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z" />
    <svg:path class="wa-phone" d="M9.2 8.2c.3-.5.8-.5 1-.1l.8 1.6c.1.3 0 .6-.2.8l-.5.5c.5 1.1 1.4 2 2.5 2.5l.5-.5c.2-.2.5-.3.8-.2l1.6.8c.4.2.4.7-.1 1-.6.5-1.4.8-2.2.6-2.4-.6-4.3-2.5-4.9-4.9-.2-.8.1-1.6.7-2.1Z" />
  `,
})
export class WhatsAppIcon {}
