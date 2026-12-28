// Pure rules for the launch SMS composer (no I/O). The send-launch-sms Edge Function enforces the
// same length limit on the server. Tested in src/test/launch-sms.test.ts.

export const LAUNCH_SMS_MAX = 306; // two SMS segments

// GSM 03.38 basic set plus its extension table. Anything else (emoji, curly quotes) makes the
// whole message UCS-2, which fits only 70 characters per SMS.
const GSM =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
const GSM_EXT = "^{}\\[~]|€";

/** How many SMS a message costs per person, and whether it fell back to UCS-2. */
export function smsSegments(message: string): {
  segments: number;
  unicode: boolean;
  units: number;
} {
  let units = 0;
  let unicode = false;
  for (const ch of message) {
    if (GSM.includes(ch)) units += 1;
    else if (GSM_EXT.includes(ch)) units += 2;
    else unicode = true;
  }
  if (unicode) {
    const length = [...message].length;
    return { segments: length <= 70 ? 1 : Math.ceil(length / 67), unicode, units: length };
  }
  return { segments: units <= 160 ? 1 : Math.ceil(units / 153), unicode, units };
}

/** A number to text -> E.164, or null. Local Zambian numbers ("0977…") get +260; a number with
 *  "+" keeps its own country code. Mirrors supabase/functions/_shared/phone.ts. */
export function textableNumber(raw: string): string | null {
  // "00243…" is how many people write "+243…", and "+260 097…" is +260 with the local 0 left in.
  const typed = raw.trim().replace(/^00/, "+");
  const digits = typed.replace(/\D/g, "").replace(/^2600(?=[579])/, "260");
  if (typed.startsWith("+")) {
    const e164 = `+${digits}`;
    if (!/^\+[1-9]\d{6,14}$/.test(e164)) return null;
    return e164.startsWith("+260") && !/^\+260[579]\d{8}$/.test(e164) ? null : e164;
  }
  const e164 = digits.startsWith("260")
    ? `+${digits}`
    : digits.startsWith("0")
      ? `+260${digits.slice(1)}`
      : `+260${digits}`;
  return /^\+260[579]\d{8}$/.test(e164) ? e164 : null;
}

/** The tracked link for this SMS: the "sms" campaign (source SMS) on the admin Traffic page. */
export const LAUNCH_SMS_LINK = "instayhomes.com/?src=sms";

export const SUGGESTED_LAUNCH_SMS = `Instay Homes: student homes for the new season are open. Browse and book your room now at ${LAUNCH_SMS_LINK} before the best ones go.`;
