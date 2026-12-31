// Instay Plus: the paid plans that unlock direct WhatsApp contact with landlords.
import { company } from "@/lib/company";
import { safePath } from "@/lib/auth-core";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/db/client";
import { useAuth } from "@/lib/auth";
import { toSignedInUser } from "@/lib/signin";
import { readJson, readRaw, useJson, useRaw, writeJson, writeRaw } from "@/lib/store";
import { useUniversities } from "@/lib/universities";
import { useQuery } from "@tanstack/react-query";
import {
  currentPlanPrices,
  earlyPlanPrices,
  planPricesQuery,
  type EarlyPrice,
  type PlanPriceTable,
  type PlanPrices,
} from "@/lib/db/plan-prices";
import { paymentsFunctionUrl } from "@/lib/payment-provider";

// Prices are real. One payment unlocks contact with every landlord. The rest of `features`
// is PLACEHOLDER copy until each plan's contents are confirmed.
export const plusPromise =
  "One payment gives you 30 days to contact every landlord on Instay Homes, as often as you like.";
export const accessPeriod = "30 days of chats";
export const plans = [
  {
    id: "self-service",
    name: "Self-service",
    price: "K199",
    amount: 199,
    currency: "ZMW",
    features: [
      "Contact every landlord on Instay Homes",
      "Message as many as you like, whenever you like",
      "Chat directly on WhatsApp, with your first message written for you",
    ],
  },
  {
    id: "assisted",
    name: "Assisted",
    price: "K399",
    amount: 399,
    currency: "ZMW",
    features: [
      "Contact every landlord on Instay Homes, as often as you like",
      "An Instay Homes helper shortlists rooms for you",
      "Help arranging viewings with landlords",
    ],
  },
  {
    id: "international",
    name: "International",
    price: "$50",
    amount: 50,
    currency: "USD",
    features: [
      "A dedicated person helps you one-on-one",
      "We shortlist rooms and arrange viewings for you",
      "Nothing to pay until you've picked a place",
    ],
  },
] as const;

export type Plan = (typeof plans)[number];

/**
 * Applies the admin-set prices to the plan list in place, so every page that reads `plans` or
 * `planById` shows them. The server charges from the same table; these are only the built-in
 * prices until it has answered.
 */
export function applyPlanPrices(prices: PlanPrices, early?: Record<string, EarlyPrice>) {
  for (const plan of plans) {
    const amount = prices[plan.id];
    if (plan.currency !== "ZMW" || !amount || amount === plan.amount) continue;
    Object.assign(plan, { amount, price: `K${amount}` });
  }
  if (early) earlyPrices = early;
}

// Early prices still running, by plan id, from the last prices loaded.
let earlyPrices: Record<string, EarlyPrice> = {};

/**
 * The prices used before the database has answered, and on pages rendered on the server. Keep in
 * step with public.plan_prices, which is what payments charge. Housing season 2027: Self-service
 * K199 and Assisted K399 until the end of Sunday 3 January (Lusaka), then K249 and K449.
 */
const EARLY_PRICE_ENDS_AT = Date.parse("2026-12-31T00:00:00+02:00"); // PREVIEW ONLY, never merge
export const builtInPlanPrices: PlanPriceTable = {
  "self-service": { amount: 199, regular: 249, earlyEndsAt: EARLY_PRICE_ENDS_AT },
  assisted: { amount: 399, regular: 449, earlyEndsAt: EARLY_PRICE_ENDS_AT },
};
// The prices last loaded from the database, once they have been.
let loadedPrices: PlanPriceTable | null = null;

/** Puts the prices that apply at `now` on the plan list, from the database once it has answered. */
function refreshPlanPrices(now = Date.now()) {
  const table = loadedPrices ?? builtInPlanPrices;
  applyPlanPrices(currentPlanPrices(table, now), earlyPlanPrices(table, now));
}
refreshPlanPrices();

/** A plan's price as shown right now, for wording that names it: "K199". */
export function planPrice(id: PlanId): string {
  refreshPlanPrices();
  return planById(id)?.price ?? "";
}

/** The last day of the early price, in Lusaka: "3 January". */
export const earlyLastDay = (endsAt: number) =>
  new Date(endsAt - 1).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "Africa/Lusaka",
  });

/**
 * A plan's early price while it runs: the regular price shown crossed out beside it, and the last
 * day it applies. Null for a plan at its regular price.
 */
export function earlyPriceOf(plan: Pick<Plan, "id" | "amount" | "currency">) {
  const early = earlyPrices[plan.id];
  if (plan.currency !== "ZMW" || !early || Date.now() >= early.endsAt) return null;
  if (early.regular <= plan.amount) return null;
  return {
    regularAmount: early.regular,
    regularPrice: `K${early.regular}`,
    endsAt: early.endsAt,
    lastDay: earlyLastDay(early.endsAt),
  };
}

/**
 * Loads the current prices and re-renders the caller when they arrive. Call it where prices show.
 * When an early price ends while the page is open, it re-renders the caller with the regular price.
 */
export function usePlanPrices(): void {
  const { data } = useQuery(planPricesQuery);
  const [now, setNow] = useState(() => Date.now());
  if (data && Object.keys(data).length) loadedPrices = data;
  refreshPlanPrices(now);
  const nextEnd = Math.min(
    ...Object.values(loadedPrices ?? builtInPlanPrices)
      .map((row) => row.earlyEndsAt ?? Infinity)
      .filter((t) => t > now),
  );
  useEffect(() => {
    // setTimeout can't wait longer than about 24 days; a page open that long reloads prices anyway.
    if (!Number.isFinite(nextEnd) || nextEnd - Date.now() > 2 ** 31 - 1) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, nextEnd - Date.now()) + 50);
    return () => clearTimeout(timer);
  }, [nextEnd]);
}
export type PlanId = Plan["id"];

export const planById = (id: string | null | undefined) =>
  plans.find((plan) => plan.id === id) ?? null;

// DEMO subscription store: remembers the payment in this browser only. Replace with the real
// subscription from your auth/billing backend (the rest of the app only calls usePlus,
// usePlusStatus and setPlus). Plus lasts 30 days and doesn't renew by itself.
const KEY = "instayhomes-plus-demo";
export const PLUS_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;
/** "Ending soon" from this many days before the end. */
export const ENDING_DAYS = 3;

export type PlusRecord = {
  plan: PlanId;
  paidAt: number;
  endsAt: number;
  reference: string;
  price: string;
  phone: string;
  email: string;
};

function parseRecord(raw: string | null): PlusRecord | null {
  if (!raw) return null;
  // Older demo versions stored just the plan id.
  if (planById(raw)) {
    const now = Date.now();
    return {
      plan: raw as PlanId,
      paidAt: now,
      endsAt: now + PLUS_DAYS * DAY,
      reference: "IH-DEMO",
      price: planById(raw)!.price,
      phone: "",
      email: "",
    };
  }
  try {
    const record = JSON.parse(raw) as PlusRecord;
    return planById(record.plan) ? record : null;
  } catch {
    return null;
  }
}

export type PlusStatus =
  | { state: "none" }
  | {
      state: "active" | "ending" | "ended";
      plan: Plan;
      record: PlusRecord;
      daysLeft: number;
      endsAt: Date;
    };

function statusOf(record: PlusRecord | null, signedIn: boolean): PlusStatus {
  if (!record || !signedIn) return { state: "none" };
  const plan = planById(record.plan)!;
  const msLeft = record.endsAt - Date.now();
  const daysLeft = Math.max(0, Math.ceil(msLeft / DAY));
  const state = msLeft <= 0 ? "ended" : daysLeft <= ENDING_DAYS ? "ending" : "active";
  return { state, plan, record, daysLeft, endsAt: new Date(record.endsAt) };
}

/** Plus for the signed-in student: none, active, ending soon or ended. */
export function usePlusStatus(): PlusStatus {
  const raw = useRaw(KEY);
  const { status, user } = useAuth();
  const userId = user?.id;
  useEffect(() => {
    if (status === "signedIn" && userId) void syncPlus(userId);
    else if (status === "signedOut") {
      const wasOpen = isOpen(parseRecord(readRaw(KEY)));
      writeRaw(KEY, null);
      if (wasOpen) refreshContacts();
    }
  }, [status, userId]);
  return useMemo(() => statusOf(parseRecord(raw), status === "signedIn"), [raw, status]);
}

/**
 * Loads the real subscription (written only by the server after Lenco confirms payment) and
 * caches it for instant display. The cache is for speed only; the database row is the truth.
 */
export async function syncPlus(userId: string): Promise<void> {
  if (!userId) return;
  const { data } = await supabase
    .from("subscriptions")
    .select(
      "plan, starts_at, ends_at, payments(reference, amount, currency, phone, email, completed_at)",
    )
    .eq("user_id", userId)
    .is("ended_at", null)
    .order("ends_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data || !planById(data.plan)) {
    const wasOpen = isOpen(parseRecord(readRaw(KEY)));
    writeRaw(KEY, null);
    if (wasOpen) refreshContacts();
    return;
  }
  const pay = Array.isArray(data.payments) ? data.payments[0] : data.payments;
  const record: PlusRecord = {
    plan: data.plan as PlanId,
    paidAt: Date.parse(pay?.completed_at ?? data.starts_at),
    endsAt: Date.parse(data.ends_at),
    reference: pay?.reference ?? "",
    // What they paid, so a later price change doesn't rewrite their receipt.
    price: paidPrice(pay?.amount, pay?.currency) ?? planById(data.plan)!.price,
    phone: pay?.phone ?? "",
    email: pay?.email ?? "",
  };
  const next = JSON.stringify(record);
  const wasOpen = isOpen(parseRecord(readRaw(KEY)));
  if (readRaw(KEY) !== next) writeRaw(KEY, next);
  if (wasOpen !== isOpen(record)) refreshContacts();
}

function paidPrice(amount: unknown, currency: unknown): string | null {
  const n = Number(amount);
  if (amount == null || !Number.isFinite(n) || n <= 0) return null;
  if (currency === "USD") return `$${n}`;
  return currency === "ZMW" ? `K${n}` : null;
}

const isOpen = (record: PlusRecord | null) => Boolean(record && record.endsAt > Date.now());
/** Landlord numbers are only sent to someone with a running plan, so reload them when that changes. */
const refreshContacts = () => void import("@/lib/homes").then((m) => m.refreshLandlordContacts());

/** The current plan while Plus is running, or null. */
export function usePlus(): Plan | null {
  const status = usePlusStatus();
  return status.state === "active" || status.state === "ending" ? status.plan : null;
}

/**
 * Records a payment. Renewing before the end adds 30 days after the current end date.
 * Pass null to remove Plus (demo reset).
 */
export function setPlus(id: PlanId | null, details: Partial<Omit<PlusRecord, "plan">> = {}) {
  if (!id) return writeRaw(KEY, null);
  const now = Date.now();
  const current = parseRecord(readRaw(KEY));
  const start = current && current.endsAt > now ? current.endsAt : now;
  const record: PlusRecord = {
    plan: id,
    paidAt: now,
    endsAt: start + PLUS_DAYS * DAY,
    reference: `IH-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    price: planById(id)!.price,
    phone: "",
    email: "",
    ...details,
  };
  writeJson(KEY, record);
}

/** "12 Dec" */
export const shortDate = (date: Date | number) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** Only allow returning to a path on this site (never an outside URL). */
export const safeReturnPath = (from: unknown) => safePath(from);

// The signed-in student, from the real auth session and profile (see src/lib/auth.ts).
export type PlusUser = {
  name: string;
  email: string;
  phone: string;
  universityId: string | null;
  university?: string | undefined;
};

/** The signed-in student, or null. `loading` is true until the first session check is done. */
export function useSignedInUser(): { loading: boolean; user: PlusUser | null } {
  const auth = useAuth();
  const list = useUniversities();
  return useMemo(() => {
    if (auth.status === "loading") return { loading: true, user: null };
    if (auth.status !== "signedIn" || !auth.user) return { loading: false, user: null };
    return { loading: false, user: toSignedInUser(auth.user, auth.profile, list) };
  }, [auth.status, auth.user, auth.profile, list]);
}

/** null while loading or signed out; use useSignedInUser when the difference matters. */
export function usePlusUser(): PlusUser | null {
  return useSignedInUser().user;
}

export const firstName = (user: PlusUser) => user.name.trim().split(/\s+/)[0] || "there";
export const initial = (user: PlusUser) => user.name.trim().charAt(0).toUpperCase() || "?";

// Remembered mobile money number, so renewing is one tap. DEMO: per browser.
const MOMO_KEY = "instayhomes-momo-demo";

export function rememberedMomoNumber(): string {
  try {
    return window.localStorage.getItem(MOMO_KEY) ?? "";
  } catch {
    return "";
  }
}

export function forgetMomoNumber() {
  writeRaw(MOMO_KEY, null);
}

export function rememberMomoNumber(phone: string) {
  try {
    window.localStorage.setItem(MOMO_KEY, phone);
  } catch {
    // Storage blocked: they type it next time.
  }
}

// Promo codes live in the database (admin Promos). The server decides what a code takes off, both
// here (a quote, so the page can show the price) and again when the payment is created. This cache
// only remembers the quotes the server gave: final price per plan, by code.
const PROMO_KEY = "instayhomes-promo-quotes";
type Quotes = Record<string, Record<string, number>>;
export const recommendedPlanId: PlanId = "assisted";

/** Re-renders the caller when a promo code has been checked. */
export const usePromoQuotes = () => useJson<Quotes>(PROMO_KEY, {});

/** Asks the server whether a code works and what it costs on each plan. Resolves true if valid. */
export async function checkPromo(code: string): Promise<boolean> {
  const clean = code.trim().toUpperCase();
  if (!clean) return false;
  try {
    const url = `${paymentsFunctionUrl()}?promo=${encodeURIComponent(clean)}`;
    const res = await fetch(url, {
      headers: { apikey: import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string },
    });
    const body = (await res.json()) as { valid?: boolean; amounts?: Record<string, number> };
    if (!body.valid || !body.amounts) return false;
    writeJson(PROMO_KEY, { ...readJson<Quotes>(PROMO_KEY, {}), [clean]: body.amounts });
    return true;
  } catch {
    return false;
  }
}

/** The discount (percent, as it works out for that plan) for a checked code, or null. */
export function promoPercent(code: string | null | undefined, planId?: PlanId) {
  if (!code) return null;
  const amounts = readJson<Quotes>(PROMO_KEY, {})[code.trim().toUpperCase()];
  if (!amounts) return null;
  const id = planId ?? (Object.keys(amounts)[0] as PlanId | undefined);
  const plan = planById(id);
  const final = id ? amounts[id] : undefined;
  if (!plan || final === undefined) return null;
  const percent = (1 - final / plan.amount) * 100;
  return percent > 0 ? percent : null;
}

/** "K399" with 10% off → "K359". Keeps the currency sign, rounds to a whole amount. */
export function discountedPrice(plan: Plan, percent: number | null) {
  if (!percent) return plan.price;
  const symbol = plan.price.replace(/[0-9.,]/g, "");
  return `${symbol}${Math.round(plan.amount * (1 - percent / 100))}`;
}

// International: talk to the team first, invoiced once they've chosen a home.
export const intlPromise =
  "Tell us a little about your move. A dedicated person helps you find a home, and you only pay once you've chosen one.";
export const intlBilling = "Invoiced once you've chosen a home";
/** The team's WhatsApp number: the company number, unless VITE_TEAM_WHATSAPP overrides it. */
export const teamWhatsApp: string =
  (import.meta.env["VITE_TEAM_WHATSAPP"] as string | undefined)?.trim() || company.phone;
export const teamReplyTime = "within 2 hours";
