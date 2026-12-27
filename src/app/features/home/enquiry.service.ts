import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export const ENQUIRY_URL = 'https://api.web3forms.com/submit';

/** Public by design. While it is empty, the form opens the visitor's email app instead. */
export const WEB3FORMS_ACCESS_KEY: string = '443c4470-62f8-46ff-90a2-31b399801e50';

export const SEND_TIMEOUT_MS = 15_000;

/** Every field in the order it is written out, with the label used in the email and in WhatsApp. */
const LABELS = {
  company: 'Company',
  name: 'Name',
  email: 'Email',
  phone: 'Phone/WhatsApp',
  website: 'Website',
  type: 'They are a',
  categories: 'Categories',
  message: 'Message',
} as const;

type EnquiryField = keyof typeof LABELS;
export type Enquiry = Readonly<Record<EnquiryField, string>>;

/** 'unknown': no answer in time, so the enquiry may or may not have arrived. */
export type SendResult = 'sent' | 'failed' | 'unknown';

const FIELDS = Object.keys(LABELS) as EnquiryField[];

function filledIn(enquiry: Enquiry): EnquiryField[] {
  return FIELDS.filter((field) => enquiry[field]);
}

function subject(enquiry: Enquiry): string {
  return `Supplier enquiry: ${enquiry.company}`;
}

export function toEmail(enquiry: Enquiry): { subject: string; body: string } {
  const lines = filledIn(enquiry).map((field) => `${LABELS[field]}: ${enquiry[field]}`);
  return {
    subject: subject(enquiry),
    body: `Hello Iruobe Ayomide Co.,\n\n${lines.join('\n')}\n\nSent from the supplier form on your website.`,
  };
}

export function toWhatsApp(enquiry: Enquiry): string {
  const lines = ['Hello Iruobe Ayomide Co. 👋', "I'd like to talk about supplying your business.", ''];
  for (const field of filledIn(enquiry)) {
    if (field === 'message') lines.push('');
    lines.push(`*${LABELS[field]}:* ${enquiry[field]}`);
  }
  return lines.join('\n');
}

function isConfirmation(reply: unknown): boolean {
  return typeof reply === 'object' && reply !== null && 'success' in reply && reply.success === true;
}

function isTimeout(error: unknown): boolean {
  return (
    error instanceof HttpErrorResponse && error.error instanceof DOMException && error.error.name === 'TimeoutError'
  );
}

@Service()
export class EnquiryService {
  private readonly http = inject(HttpClient);

  async send(enquiry: Enquiry): Promise<SendResult> {
    const body: Record<string, string> = {
      access_key: WEB3FORMS_ACCESS_KEY,
      subject: subject(enquiry),
      from_name: 'Iruobe Ayomide Co. website',
      replyto: enquiry.email,
    };
    for (const field of filledIn(enquiry)) body[LABELS[field]] = enquiry[field];

    try {
      const reply = await firstValueFrom(
        this.http.post<unknown>(ENQUIRY_URL, body, {
          headers: { Accept: 'application/json' },
          timeout: SEND_TIMEOUT_MS,
        }),
      );
      return isConfirmation(reply) ? 'sent' : 'failed';
    } catch (error) {
      return isTimeout(error) ? 'unknown' : 'failed';
    }
  }
}
