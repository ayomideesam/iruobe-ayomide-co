import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ENQUIRY_URL, Enquiry, EnquiryService, SEND_TIMEOUT_MS, toEmail, toWhatsApp } from './enquiry.service';

const enquiry: Enquiry = {
  company: 'Sample Foods Ltd',
  name: 'Ada Sample',
  email: 'ada@example.com',
  phone: '',
  website: '',
  type: 'Wholesaler',
  categories: '',
  message: 'MOQ is 24',
};

describe('EnquiryService', () => {
  let http: HttpTestingController;
  let service: EnquiryService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(EnquiryService);
  });
  afterEach(() => http.verify());

  it('sends the filled-in fields under their labels, with a time limit', async () => {
    const result = service.send(enquiry);
    const call = http.expectOne(ENQUIRY_URL);
    const { request } = call;
    expect(request.timeout).toBe(SEND_TIMEOUT_MS);
    expect(request.body).toEqual({
      access_key: expect.any(String),
      subject: 'Supplier enquiry: Sample Foods Ltd',
      from_name: 'Iruobe Ayomide Co. website',
      replyto: 'ada@example.com',
      Company: 'Sample Foods Ltd',
      Name: 'Ada Sample',
      Email: 'ada@example.com',
      'They are a': 'Wholesaler',
      Message: 'MOQ is 24',
    });
    call.flush({ success: true });
    await result;
  });

  it.each([
    ['a confirmation', { success: true }, 'sent'],
    ['a refusal', { success: false }, 'failed'],
    ['an empty reply', null, 'failed'],
  ])('reads %s', async (_name, reply, expected) => {
    const result = service.send(enquiry);
    http.expectOne(ENQUIRY_URL).flush(reply);
    expect(await result).toBe(expected);
  });

  it('claims nothing after a timeout, and reports any other network error as failed', async () => {
    const timedOut = service.send(enquiry);
    http.expectOne(ENQUIRY_URL).error(new DOMException('signal timed out', 'TimeoutError') as unknown as ProgressEvent);
    expect(await timedOut).toBe('unknown');

    const offline = service.send(enquiry);
    http.expectOne(ENQUIRY_URL).error(new ProgressEvent('error'));
    expect(await offline).toBe('failed');
  });
});

describe('messages for other apps', () => {
  it('writes the WhatsApp message with a blank line before the free text', () => {
    expect(toWhatsApp(enquiry)).toBe(
      [
        'Hello Iruobe Ayomide Co. 👋',
        "I'd like to talk about supplying your business.",
        '',
        '*Company:* Sample Foods Ltd',
        '*Name:* Ada Sample',
        '*Email:* ada@example.com',
        '*They are a:* Wholesaler',
        '',
        '*Message:* MOQ is 24',
      ].join('\n'),
    );
  });

  it('writes the email used when there is no access key', () => {
    const { subject, body } = toEmail(enquiry);
    expect(subject).toBe('Supplier enquiry: Sample Foods Ltd');
    expect(body).toContain('Company: Sample Foods Ltd\nName: Ada Sample\nEmail: ada@example.com\nThey are a: Wholesaler\nMessage: MOQ is 24');
  });
});
