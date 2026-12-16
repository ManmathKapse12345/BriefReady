/**
 * Emails and phone numbers are replaced by tokens on our server, before the text goes to a model.
 * Quotes that come back are un-masked before they are checked against the original.
 */
export type Masked = { masked: string; table: Record<string, string>; count: number };

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE = /(?<![\w])(?:\+\d[\d\s().-]{8,}\d|(?:0|91)?[6-9]\d{4}[\s-]?\d{5})(?![\w])/g;

export function maskPii(text: string): Masked {
  const table: Record<string, string> = {};
  let e = 0;
  let p = 0;
  let masked = text.replace(EMAIL, (m) => {
    const token = `[email-${++e}]`;
    table[token] = m;
    return token;
  });
  masked = masked.replace(PHONE, (m) => {
    const digits = m.replace(/\D/g, "");
    if (digits.length < 10) return m;
    const token = `[phone-${++p}]`;
    table[token] = m;
    return token;
  });
  return { masked, table, count: e + p };
}

export function unmask(s: string, table: Record<string, string>): string {
  return s.replace(/\[(?:email|phone)-\d+\]/g, (t) => table[t] ?? t);
}
