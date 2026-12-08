// Promo codes: the shape of a code, what it did, and the pure helpers the Promos pages use.
// Definitions live in the database (src/lib/db/partners.ts); who used a code is not stored yet.
import type { PlanId } from "@/lib/plus";

export type PromoUse = {
  name: string;
  email: string;
  plan: PlanId;
  date: string;
  amount: number;
  currency: "ZMW" | "USD";
};
export type Promo = {
  code: string;
  type: "percent" | "fixed";
  value: number;
  plans: PlanId[];
  limit: number | null;
  starts: string;
  ends: string;
  /** Display name only, kept for older pages. The real link is the partner's `promoCodes` in src/lib/admin-partners.ts. */
  partner: string | null;
  partnerId: string | null;
  active: boolean;
  uses: PromoUse[];
};

export const promoStats = (p: Promo) => ({
  subscribers: new Set(p.uses.map((u) => u.email)).size,
  revenueZMW: p.uses.filter((u) => u.currency === "ZMW").reduce((t, u) => t + u.amount, 0),
  revenueUSD: p.uses.filter((u) => u.currency === "USD").reduce((t, u) => t + u.amount, 0),
});

/* ── Promo code helpers (list, drawer and the new-code window) ── */
/** Today (UTC): codes are judged live, paused, ended or scheduled against it. */
export const PROMO_TODAY = new Date().toISOString().slice(0, 10);
export type PromoStatus = "active" | "paused" | "ended" | "scheduled";
/** Ended once its end date has passed; paused when switched off; scheduled before it starts. */
export const promoStatus = (
  p: Pick<Promo, "active" | "starts" | "ends">,
  today = PROMO_TODAY,
): PromoStatus =>
  p.ends < today ? "ended" : !p.active ? "paused" : p.starts > today ? "scheduled" : "active";
export const promoStatusLabel: Record<PromoStatus, string> = {
  active: "Live",
  paused: "Paused",
  ended: "Ended",
  scheduled: "Starts later",
};
export const promoDiscount = (p: Pick<Promo, "type" | "value">) =>
  p.type === "percent" ? `${p.value}% off` : `K${p.value} off`;
/** Six letters and numbers, without look-alikes (0/O, 1/I). */
export const generatePromoCode = (rand: () => number = Math.random) =>
  Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(rand() * 32)]).join(
    "",
  );
export type PromoInput = Pick<
  Promo,
  "code" | "type" | "value" | "plans" | "limit" | "starts" | "ends"
>;
export function validatePromo(existing: Pick<Promo, "code">[], p: PromoInput): string | null {
  if (!/^[A-Z0-9]{3,20}$/.test(p.code))
    return "The code needs 3 to 20 capital letters or numbers, with no spaces.";
  if (existing.some((x) => x.code === p.code))
    return `${p.code} is already taken. Try another code.`;
  if (!Number.isFinite(p.value) || p.value <= 0) return "Enter how much the code takes off.";
  if (p.type === "percent" && p.value > 100) return "A percent discount can't be more than 100%.";
  if (p.plans.length === 0) return "Pick at least one plan the code works on.";
  if (p.limit !== null && !(Number.isInteger(p.limit) && p.limit > 0))
    return "Max uses should be a whole number, or leave it empty for no limit.";
  if (p.ends < p.starts) return "The end date is before the start date.";
  return null;
}
