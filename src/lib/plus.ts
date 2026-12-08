// Instay Plus: the paid plans that unlock direct WhatsApp contact with landlords.
import { company } from "@/lib/company";
import { safePath } from "@/lib/auth-core";
import { useEffect, useMemo } from "react";
import { supabase } from "@/lib/db/client";
import { useAuth } from "@/lib/auth";
import { toSignedInUser } from "@/lib/signin";
import { readRaw, useRaw, writeJson, writeRaw } from "@/lib/store";
import { useUniversities } from "@/lib/universities";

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
  const { status, user } = useAuth();
  const userId = user?.id;
  useEffect(() => {
    if (status === "signedIn" && userId) void syncPlus(userId);
    else if (status === "signedOut") writeRaw(KEY, null);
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
    .order("ends_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data || !planById(data.plan)) return void writeRaw(KEY, null);
  const pay = Array.isArray(data.payments) ? data.payments[0] : data.payments;
  const record: PlusRecord = {
    plan: data.plan as PlanId,
    paidAt: Date.parse(pay?.completed_at ?? data.starts_at),
    endsAt: Date.parse(data.ends_at),
    reference: pay?.reference ?? "",
    price: planById(data.plan)!.price,
    phone: pay?.phone ?? "",
    email: pay?.email ?? "",
  };
  const next = JSON.stringify(record);
  if (readRaw(KEY) !== next) writeRaw(KEY, next);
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

// Promo codes. None are built in: real codes and their discounts belong in the database and must
// be checked on the server when the payment is created. Until then no code is accepted.
const promoCodes: Record<string, number> = {};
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
/** The team's WhatsApp number: the company number, unless VITE_TEAM_WHATSAPP overrides it. */
export const teamWhatsApp: string =
  (import.meta.env["VITE_TEAM_WHATSAPP"] as string | undefined)?.trim() || company.phone;
export const teamReplyTime = "within 2 hours";
