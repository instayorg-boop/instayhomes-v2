// Ported from the property management app (supabase/functions/_shared/phone.ts).
/** Zambian numbers in local format ("0977 502 913") or E.164 ("+260977502913") -> E.164, which
 *  Africa's Talking expects. A number that already starts with "+" keeps its own country code. */
export function toE164Zambia(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return `+${digits}`;
  if (digits.startsWith("260")) return `+${digits}`;
  if (digits.startsWith("0")) return `+260${digits.slice(1)}`;
  return `+260${digits}`;
}

/** True for a number Africa's Talking can be asked to text: E.164 from any country, and for Zambia
 *  (+260) a full mobile number (9 digits starting 5, 7 or 9), since a short or landline +260 number
 *  can't receive SMS. */
export function isTextable(e164: string): boolean {
  if (!/^\+[1-9]\d{6,14}$/.test(e164)) return false;
  return e164.startsWith("+260") ? /^\+260[579]\d{8}$/.test(e164) : true;
}
