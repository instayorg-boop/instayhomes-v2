// Instay Plus: the paid plans that unlock direct WhatsApp contact with landlords.
import { useMemo } from "react";
import { readRaw, useRaw, writeJson, writeRaw } from "@/lib/store";

// Prices are real. One payment unlocks contact with every landlord. The rest of `features`
// is PLACEHOLDER copy until each plan's contents are confirmed.
export const plusPromise =
  "One payment gives you 30 days to contact every landlord on Instayhomes, as often as you like.";
export const accessPeriod = "30 days of chats";
export const plans = [
  {
    id: "self-service",
    name: "Self-service",
    price: "K199",
    amount: 199,
    currency: "ZMW",
    features: [
      "Contact every landlord on Instayhomes",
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
      "Contact every landlord on Instayhomes, as often as you like",
      "An Instayhomes helper shortlists rooms for you",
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
  const user = useRaw(USER_KEY);
  return useMemo(() => statusOf(parseRecord(raw), Boolean(user)), [raw, user]);
}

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

/** DEMO only: move the end date so the active, ending and ended states can be seen. */
export function setPlusDaysLeft(days: number) {
  const current = parseRecord(readRaw(KEY));
  if (!current) return;
  const endsAt = Date.now() + days * DAY - (days <= 0 ? DAY : 0);
  writeJson(KEY, { ...current, endsAt, paidAt: endsAt - PLUS_DAYS * DAY });
}

/** "12 Dec" */
export const shortDate = (date: Date | number) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** Only allow returning to a path on this site (never an outside URL). */
export function safeReturnPath(from: unknown) {
  return typeof from === "string" && from.startsWith("/") && !from.startsWith("//") ? from : "/";
}

// DEMO sign-in (stands in for "Continue with Google"). Replace with real auth; the payment
// flow only needs usePlusUser() and to be sent back to the same /plans URL after sign-in.
export type PlusUser = {
  name: string;
  email: string;
  university?: string | undefined;
  via?: "google" | "email" | undefined;
};
const USER_KEY = "instayhomes-user-demo";

export function usePlusUser(): PlusUser | null {
  const raw = useRaw(USER_KEY);
  return useMemo(() => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PlusUser;
    } catch {
      return null;
    }
  }, [raw]);
}

export function setPlusUser(user: PlusUser | null) {
  writeJson(USER_KEY, user);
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

// Promo codes. PLACEHOLDER: real codes and their discounts belong in the database and must be
// checked on the server when the payment is created; this list only drives the demo.
const promoCodes: Record<string, number> = { STUDENT10: 10 };
export const recommendedPlanId: PlanId = "assisted";

/** The discount (percent) for a code, or null if it isn't valid. */
export function promoPercent(code: string | null | undefined) {
  if (!code) return null;
  return promoCodes[code.trim().toUpperCase()] ?? null;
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
// PLACEHOLDER team WhatsApp number: replace with the real one.
export const teamWhatsApp = "+260 970 000 123";
export const teamReplyTime = "within 2 hours";

// DEMO accounts: which emails have signed up in this browser, so returning students skip the
// "What should we call you?" step. Real accounts come from the auth backend.
const ACCOUNTS_KEY = "instayhomes-accounts-demo";

export function findAccount(email: string): PlusUser | null {
  try {
    const list = JSON.parse(window.localStorage.getItem(ACCOUNTS_KEY) ?? "[]") as PlusUser[];
    return list.find((user) => user.email.toLowerCase() === email.trim().toLowerCase()) ?? null;
  } catch {
    return null;
  }
}

export function saveAccount(user: PlusUser) {
  try {
    const list = JSON.parse(window.localStorage.getItem(ACCOUNTS_KEY) ?? "[]") as PlusUser[];
    const rest = list.filter((u) => u.email.toLowerCase() !== user.email.toLowerCase());
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...rest, user]));
  } catch {
    // Storage blocked: they'll be asked their name again next time.
  }
}
