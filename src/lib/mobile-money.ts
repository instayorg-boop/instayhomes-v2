// Zambian mobile numbers and their networks. The server has the same rules in
// supabase/functions/_shared/core.ts (parsePhone); keep the two in step.
export type Network = "airtel" | "mtn" | "zamtel";

export const networkNames: Record<Network, string> = {
  airtel: "Airtel Money",
  mtn: "MTN MoMo",
  zamtel: "Zamtel Kwacha",
};

/** "+260 57 019 0173", "0570190173" or "570190173" -> "570190173". */
export const localDigits = (phone: string) =>
  phone.replace(/\D/g, "").replace(/^260/, "").replace(/^0/, "");

/** The network by the number's first two digits, or null when we can't tell (yet). */
export function networkOf(phone: string): Network | null {
  const digits = localDigits(phone);
  // 09x and 07x are the older ranges, 05x the ones ZICTA added at the end of 2024.
  if (!/^[579]/.test(digits)) return null;
  return ({ "5": "zamtel", "6": "mtn", "7": "airtel" } as const)[digits[1] as "5"] ?? null;
}

/** A full Zambian mobile number, whether or not we know its network. */
export const isMobileNumber = (phone: string) => /^[579]\d{8}$/.test(localDigits(phone));
