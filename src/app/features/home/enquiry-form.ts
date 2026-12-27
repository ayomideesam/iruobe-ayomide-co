import { Component, ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { CONTACT_EMAIL, whatsAppUrl } from '../../core/contact';
import { WhatsAppIcon } from '../../shared/whatsapp-icon';
import { ENQUIRY_URL, Enquiry, EnquiryService, WEB3FORMS_ACCESS_KEY, toEmail, toWhatsApp } from './enquiry.service';

type Status = 'ok' | 'mail' | 'unsure' | 'error';
type Control = HTMLInputElement | HTMLSelectElement;

function problemWith(control: Control): string {
  if (!control.value.trim()) return 'Please fill this in.';
  if (control.checkValidity()) return '';
  return control.type === 'email' ? 'Please enter a valid email address.' : 'Please check this field.';
}

function openLink(href: string, newTab: boolean): void {
  const link = document.createElement('a');
  link.href = href;
  if (newTab) {
    link.target = '_blank';
    link.rel = 'noopener';
  }
  link.hidden = true;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/**
 * Supplier enquiry form.
 *
 * The browser owns the field values, not Angular. The page is usable before Angular starts, and a form model
 * would overwrite what the visitor has already typed. `action`, `method` and the hidden fields make the form
 * post privately if the scripts never load.
 */
@Component({
  selector: 'form[appEnquiryForm]',
  imports: [WhatsAppIcon],
  templateUrl: './enquiry-form.html',
  host: {
    action: ENQUIRY_URL,
    method: 'post',
    '[attr.novalidate]': "started() ? '' : null", // our own messages replace the browser's once Angular runs
    '(submit)': 'send($event)',
    '(input)': 'clearError($event)',
    '(change)': 'clearError($event)',
  },
})
export class EnquiryForm {
  private readonly enquiries = inject(EnquiryService);
  private readonly injector = inject(Injector);
  private readonly form = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;

  protected readonly accessKey = WEB3FORMS_ACCESS_KEY;
  protected readonly started = signal(false);
  protected readonly sending = signal(false);
  protected readonly status = signal<Status | null>(null);
  protected readonly copyLabel = signal('Copy email address');
  /** Message per field name. '' means the field had a problem that is now corrected. */
  protected readonly errors = signal<Readonly<Record<string, string | undefined>>>({});

  constructor() {
    afterNextRender(() => this.started.set(true));
  }

  protected async send(event: Event): Promise<void> {
    event.preventDefault();
    // The button is disabled on the next render, which is too late for a double click.
    if (this.sending()) return;
    this.show(null);
    if (!this.validate()) return;

    if (new FormData(this.form).get('botcheck')) { // silently drop bots
      this.form.reset();
      this.show('ok');
      return;
    }

    const enquiry = this.read();
    if (!WEB3FORMS_ACCESS_KEY) {
      const { subject, body } = toEmail(enquiry);
      openLink(`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, false);
      this.show('mail');
      return;
    }

    this.sending.set(true);
    const result = await this.enquiries.send(enquiry);
    this.sending.set(false);
    if (result === 'sent') this.form.reset();
    // After a timeout the enquiry may or may not have arrived, so don't claim either.
    this.show(result === 'sent' ? 'ok' : result === 'unknown' ? 'unsure' : 'error');
  }

  protected sendOnWhatsApp(): void {
    this.show(null);
    if (this.validate()) openLink(whatsAppUrl(toWhatsApp(this.read())), true);
  }

  protected clearError(event: Event): void {
    const control = event.target;
    if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement)) return;
    if (this.errors()[control.name]) this.errors.update((errors) => ({ ...errors, [control.name]: '' }));
  }

  protected async copyEmail(): Promise<void> {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
    } catch {
      return; // the address is written out beside the button
    }
    this.copyLabel.set('Copied ✓');
    setTimeout(() => this.copyLabel.set('Copy email address'), 2000);
  }

  private read(): Enquiry {
    const data = new FormData(this.form);
    const text = (name: keyof Enquiry) => String(data.get(name) ?? '').trim();
    return {
      company: text('company'),
      name: text('name'),
      email: text('email'),
      phone: text('phone'),
      website: text('website'),
      type: text('type'),
      categories: text('categories'),
      message: text('message'),
    };
  }

  private validate(): boolean {
    const errors = { ...this.errors() };
    let firstInvalid: Control | undefined;
    for (const control of this.form.querySelectorAll<Control>('[required]')) {
      const problem = problemWith(control);
      if (problem) firstInvalid ??= control;
      if (problem || errors[control.name]) errors[control.name] = problem;
    }
    this.errors.set(errors);
    this.focusAfterRender(firstInvalid);
    return !firstInvalid;
  }

  private show(status: Status | null): void {
    this.status.set(status);
    if (status) this.focusAfterRender(this.form.querySelector<HTMLElement>(`[data-status="${status}"]`), true);
  }

  /** Waits until the message is on the page, so that screen readers announce it with the focus. */
  private focusAfterRender(element: HTMLElement | null | undefined, preventScroll = false): void {
    if (element) afterNextRender(() => element.focus({ preventScroll }), { injector: this.injector });
  }
}
