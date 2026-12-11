// Ported from the property management app (supabase/functions/_shared/phone.ts).
/** Zambian numbers in local format ("0977 502 913") or E.164 ("+260977502913") -> E.164, which
 *  Africa's Talking expects. */
export function toE164Zambia(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("260")) return `+${digits}`;
  if (digits.startsWith("0")) return `+260${digits.slice(1)}`;
  return `+260${digits}`;
}

/** True for a Zambian mobile number in E.164: +260 then 9 digits starting 7 or 9. */
export function isZambianMobile(e164: string): boolean {
  return /^\+260[79]\d{8}$/.test(e164);
}
