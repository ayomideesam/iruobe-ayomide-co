export const CONTACT_EMAIL = 'iruobeakhigbe@gmail.com';

const WHATSAPP_NUMBER = '2347038772342'; // international format, digits only

export function whatsAppUrl(text: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
