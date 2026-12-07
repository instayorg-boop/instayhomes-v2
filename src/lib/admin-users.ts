// DEMO admin data for Users: sample rows shaped like the real tables (users, payments,
// subscriptions, admin_notes, audit_log, user_activity). Changes are kept in this browser
// only. When Lovable's database is connected, swap `useAdminDb` and the actions below for
// real queries; the pages only use what this file exports.
import { readJson, useJson, writeJson } from "@/lib/store";
import { plans, PLUS_DAYS, type PlanId } from "@/lib/plus";
import { logChange } from "@/lib/admin-audit";
import { getCurrentAdmin } from "@/lib/admin-team";

/* ── Table shapes ── */
export type Source =
  "instagram" | "tiktok" | "facebook" | "whatsapp" | "google" | "friend" | "promo" | "other";
export type Currency = "ZMW" | "USD";
export type PaymentMethod =
  "mtn-momo" | "airtel-money" | "zamtel-kwacha" | "card" | "cash" | "bank-transfer";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  universityId: string | null;
  signedUpAt: string; // ISO datetime
  source: Source;
  sourceDetail: string | null; // e.g. "Mwila's video", "Story ad, Nov"
  promoCode: string | null;
};

export type Payment = {
  id: string;
  userId: string;
  plan: PlanId;
  amount: number;
  currency: Currency;
  method: PaymentMethod;
  channel: "online" | "manual";
  status: "succeeded" | "failed" | "abandoned";
  failureReason: string | null; // what the payment provider told us
  reference: string | null; // provider or mobile money transaction ID
  promoCode: string | null;
  createdAt: string; // ISO datetime
  recordedBy: string | null; // team member, for manual payments
  refundedAt: string | null;
  refundReason: string | null;
  refundedBy: string | null;
};

export type Subscription = {
  id: string;
  userId: string;
  paymentId: string;
  plan: PlanId;
  startsAt: string; // YYYY-MM-DD
  endsAt: string; // YYYY-MM-DD, access stops at the start of this day
  endedAt: string | null; // ended early by the team (or by a refund)
};

export type AdminNote = { id: string; userId: string; body: string; by: string; at: string };

export type UserActivity = {
  id: string;
  userId: string;
  kind: "contact" | "save" | "report";
  homeName: string;
  detail: string | null;
  at: string;
};

export type AdminDb = {
  users: AdminUser[];
  payments: Payment[];
  subscriptions: Subscription[];
  notes: AdminNote[];
  activity: UserActivity[];
};

/* ── Labels ── */
export const sourceLabel: Record<Source, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  google: "Google search",
  friend: "A friend",
  promo: "Promo code",
  other: "Other",
};
export const methodLabel: Record<PaymentMethod, string> = {
  "mtn-momo": "MTN MoMo",
  "airtel-money": "Airtel Money",
  "zamtel-kwacha": "Zamtel Kwacha",
  card: "Card",
  cash: "Cash",
  "bank-transfer": "Bank transfer",
};
export const manualMethods: PaymentMethod[] = [
  "mtn-momo",
  "airtel-money",
  "zamtel-kwacha",
  "cash",
  "bank-transfer",
];

/* ── Dates ── */
const DAY = 24 * 60 * 60 * 1000;
export const todayIso = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/* ── Status ── */
export const EXPIRING_DAYS = 7;
export type UserStatusKind = "signed-up" | "payment-failed" | "active" | "expiring" | "expired";
export type UserStatus = {
  kind: UserStatusKind;
  daysLeft: number;
  current: Subscription | null;
  lastFailed: Payment | null;
};

export const statusLabel: Record<UserStatusKind, string> = {
  "signed-up": "Signed up, never paid",
  "payment-failed": "Payment failed",
  active: "Active",
  expiring: "Expiring soon",
  expired: "Expired",
};

/** Running now, or booked to start later (a manual grant can start on a future date). */
export const isLive = (s: Subscription, now = Date.now()) =>
  !s.endedAt && Date.parse(s.endsAt) > now;
export const hasStarted = (s: Subscription, now = Date.now()) => Date.parse(s.startsAt) <= now;

export const daysLeftOf = (s: Subscription, now = Date.now()) =>
  Math.max(0, Math.ceil((Date.parse(s.endsAt) - now) / DAY));

/**
 * Active or expiring if access runs today. Otherwise "payment failed" if their latest attempt
 * failed (and came after any successful one), "expired" if they once had access, and
 * "signed up" if they never paid.
 */
export function userStatus(db: AdminDb, userId: string, now = Date.now()): UserStatus {
  const subs = db.subscriptions.filter((s) => s.userId === userId);
  const current =
    subs.filter((s) => isLive(s, now)).sort((a, b) => b.endsAt.localeCompare(a.endsAt))[0] ?? null;
  const pays = db.payments
    .filter((p) => p.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const latest = pays[0] ?? null;
  const lastFailed = pays.find((p) => p.status !== "succeeded") ?? null;
  if (current) {
    const daysLeft = daysLeftOf(current, now);
    return {
      kind: daysLeft <= EXPIRING_DAYS ? "expiring" : "active",
      daysLeft,
      current,
      lastFailed,
    };
  }
  if (latest && latest.status !== "succeeded")
    return { kind: "payment-failed", daysLeft: 0, current: null, lastFailed: latest };
  if (subs.length) return { kind: "expired", daysLeft: 0, current: null, lastFailed };
  return { kind: "signed-up", daysLeft: 0, current: null, lastFailed: null };
}

/** Paid in, minus refunds, per currency. */
export function userTotals(db: AdminDb, userId: string) {
  const ok = db.payments.filter(
    (p) => p.userId === userId && p.status === "succeeded" && !p.refundedAt,
  );
  return {
    ZMW: ok.filter((p) => p.currency === "ZMW").reduce((t, p) => t + p.amount, 0),
    USD: ok.filter((p) => p.currency === "USD").reduce((t, p) => t + p.amount, 0),
  };
}

/* ── Sample rows ── */
const planOf = (id: PlanId) => plans.find((p) => p.id === id)!;
const counters: Record<string, number> = {};
let n = 0; // also makes sample references unique
const nextId = (prefix: string) => {
  n++;
  return `${prefix}-${(counters[prefix] = (counters[prefix] ?? 0) + 1)}`;
};

function seed(): AdminDb {
  const db: AdminDb = { users: [], payments: [], subscriptions: [], notes: [], activity: [] };
  const user = (u: Omit<AdminUser, "id" | "email"> & { email?: string }) => {
    const id = nextId("u");
    db.users.push({
      ...u,
      id,
      email: u.email ?? `${u.name.split(" ")[0]!.toLowerCase()}@mail.com`,
    });
    return id;
  };
  const pay = (
    userId: string,
    plan: PlanId,
    at: string,
    p: Partial<Payment> & { discount?: number } = {},
  ) => {
    const { discount = 0, ...rest } = p;
    const pl = planOf(plan);
    const payment: Payment = {
      id: nextId("pay"),
      userId,
      plan,
      amount: Math.round(pl.amount * (1 - discount)),
      currency: pl.currency,
      method: "mtn-momo",
      channel: "online",
      status: "succeeded",
      failureReason: null,
      reference: `MP${at.replace(/\D/g, "").slice(2, 10)}${n}`,
      promoCode: null,
      createdAt: at,
      recordedBy: null,
      refundedAt: null,
      refundReason: null,
      refundedBy: null,
      ...rest,
    };
    db.payments.push(payment);
    if (payment.status === "succeeded") {
      const start = at.slice(0, 10);
      db.subscriptions.push({
        id: nextId("sub"),
        userId,
        paymentId: payment.id,
        plan,
        startsAt: start,
        endsAt: addDays(start, PLUS_DAYS),
        endedAt: null,
      });
    }
    return payment;
  };
  const did = (
    userId: string,
    kind: UserActivity["kind"],
    homeName: string,
    at: string,
    detail: string | null = null,
  ) => db.activity.push({ id: nextId("act"), userId, kind, homeName, detail, at });

  const chipo = user({
    name: "Chipo Mulenga",
    phone: "+260 971 234 501",
    universityId: "unza",
    signedUpAt: "2026-11-01T18:20:00Z",
    source: "promo",
    sourceDetail: "UNZA Students' Union poster",
    promoCode: "UNZA25",
  });
  pay(chipo, "self-service", "2026-11-02T09:14:00Z", { discount: 0.25, promoCode: "UNZA25" });
  did(chipo, "contact", "Kabulonga shared house", "2026-11-02T09:30:00Z");
  did(chipo, "contact", "Rhodes Park ladies' flat", "2026-11-03T14:05:00Z");
  did(chipo, "save", "Rhodes Park ladies' flat", "2026-11-03T14:01:00Z");

  const bwalya = user({
    name: "Bwalya Tembo",
    phone: "+260 966 410 222",
    universityId: "unza",
    signedUpAt: "2026-11-05T07:50:00Z",
    source: "promo",
    sourceDetail: null,
    promoCode: "UNZA25",
  });
  pay(bwalya, "assisted", "2026-11-05T08:02:00Z", {
    discount: 0.25,
    promoCode: "UNZA25",
    method: "airtel-money",
  });

  const mutale = user({
    name: "Mutale Zulu",
    phone: "+260 977 880 113",
    universityId: "unza",
    signedUpAt: "2026-11-08T20:11:00Z",
    source: "instagram",
    sourceDetail: "Story ad, November",
    promoCode: "UNZA25",
  });
  pay(mutale, "self-service", "2026-11-09T10:40:00Z", {
    discount: 0.25,
    promoCode: "UNZA25",
    status: "failed",
    failureReason: "Insufficient funds",
    reference: null,
  });
  pay(mutale, "self-service", "2026-11-09T16:02:00Z", { discount: 0.25, promoCode: "UNZA25" });
  did(mutale, "contact", "Kabulonga shared house", "2026-11-10T11:00:00Z");
  did(
    mutale,
    "report",
    "Kabulonga shared house",
    "2026-11-12T08:45:00Z",
    "Room in the photos was already taken",
  );

  const natasha = user({
    name: "Natasha Lungu",
    phone: "+260 955 102 774",
    universityId: "unilus",
    signedUpAt: "2026-11-16T12:00:00Z",
    source: "promo",
    sourceDetail: null,
    promoCode: "UNZA25",
  });
  pay(natasha, "self-service", "2026-11-16T12:09:00Z", { discount: 0.25, promoCode: "UNZA25" });
  did(natasha, "save", "Rhodes Park ladies' flat", "2026-11-17T19:20:00Z");

  const kondwani = user({
    name: "Kondwani Sakala",
    phone: "+260 978 551 900",
    universityId: "unza",
    signedUpAt: "2026-11-20T22:15:00Z",
    source: "promo",
    sourceDetail: null,
    promoCode: "UNZA25",
  });
  pay(kondwani, "assisted", "2026-11-21T08:30:00Z", { discount: 0.25, promoCode: "UNZA25" });

  const thandiwe = user({
    name: "Thandiwe Daka",
    phone: "+260 963 778 410",
    universityId: "cbu",
    signedUpAt: "2026-11-12T17:45:00Z",
    source: "tiktok",
    sourceDetail: "Mwila's video",
    promoCode: "MWILA10",
  });
  pay(thandiwe, "self-service", "2026-11-12T17:52:00Z", {
    discount: 0.1,
    promoCode: "MWILA10",
    method: "airtel-money",
  });
  did(thandiwe, "contact", "Riverside student rooms", "2026-11-13T10:10:00Z");

  const joseph = user({
    name: "Joseph Kapata",
    phone: "+260 974 330 128",
    universityId: "cbu",
    signedUpAt: "2026-11-18T13:00:00Z",
    source: "tiktok",
    sourceDetail: "Mwila's video",
    promoCode: "MWILA10",
  });
  pay(joseph, "self-service", "2026-11-18T13:04:00Z", { discount: 0.1, promoCode: "MWILA10" });

  const esther = user({
    name: "Esther Moyo",
    phone: "+260 969 115 662",
    universityId: "unza",
    signedUpAt: "2026-11-24T09:30:00Z",
    source: "tiktok",
    sourceDetail: "Mwila's video",
    promoCode: "MWILA10",
  });
  pay(esther, "self-service", "2026-11-24T09:41:00Z", { discount: 0.1, promoCode: "MWILA10" });

  const amara = user({
    name: "Amara Okafor",
    email: "amara.okafor@mail.com",
    phone: "+234 803 555 0192",
    universityId: "unza",
    signedUpAt: "2026-10-13T15:00:00Z",
    source: "google",
    sourceDetail: null,
    promoCode: "ABROAD15",
  });
  pay(amara, "international", "2026-10-14T11:20:00Z", {
    discount: 0.15,
    promoCode: "ABROAD15",
    method: "card",
    reference: "ch_3Pq81Kd2",
  });

  const lisa = user({
    name: "Lisa Mumba",
    phone: "+260 957 220 381",
    universityId: "cavendish",
    signedUpAt: "2026-08-02T10:00:00Z",
    source: "facebook",
    sourceDetail: null,
    promoCode: "WELCOME",
  });
  pay(lisa, "assisted", "2026-08-03T10:12:00Z", { discount: 50 / 399, promoCode: "WELCOME" });

  const mercy = user({
    name: "Mercy Njobvu",
    phone: "+260 976 004 551",
    universityId: "unza",
    signedUpAt: "2026-11-19T08:00:00Z",
    source: "instagram",
    sourceDetail: "Saw a post",
    promoCode: null,
  });
  pay(mercy, "self-service", "2026-11-19T08:10:00Z", {
    status: "failed",
    failureReason: "Mobile money timed out: no PIN entered",
    reference: null,
  });
  const mercyPay = pay(mercy, "self-service", "2026-11-20T09:00:00Z", {
    channel: "manual",
    reference: "MP241120.1543.C88213",
    recordedBy: "Bupe S.",
  });
  did(mercy, "contact", "Kabulonga shared house", "2026-11-20T12:30:00Z");

  const david = user({
    name: "David Simukonda",
    phone: "+260 968 909 230",
    universityId: "zcas",
    signedUpAt: "2026-11-11T19:00:00Z",
    source: "google",
    sourceDetail: null,
    promoCode: null,
  });
  pay(david, "assisted", "2026-11-11T19:06:00Z", { method: "airtel-money" });

  const priya = user({
    name: "Priya Shah",
    email: "priya.shah@mail.com",
    phone: "+91 98200 41177",
    universityId: "unilus",
    signedUpAt: "2026-11-02T06:40:00Z",
    source: "google",
    sourceDetail: null,
    promoCode: null,
  });
  pay(priya, "international", "2026-11-03T06:55:00Z", { method: "card", reference: "ch_3Qa02Lm9" });

  const peter = user({
    name: "Peter Kunda",
    phone: "+260 979 663 017",
    universityId: "unza",
    signedUpAt: "2026-11-06T13:00:00Z",
    source: "friend",
    sourceDetail: null,
    promoCode: null,
  });
  pay(peter, "self-service", "2026-11-06T13:05:00Z");
  const dup = pay(peter, "self-service", "2026-11-06T13:07:00Z");
  dup.refundedAt = "2026-11-07T08:20:00Z";
  dup.refundReason = "Paid twice by mistake";
  dup.refundedBy = "Mwansa K.";
  db.subscriptions.find((s) => s.paymentId === dup.id)!.endedAt = dup.refundedAt;

  const kelvin = user({
    name: "Kelvin Mwape",
    phone: "+260 977 450 819",
    universityId: "unza",
    signedUpAt: "2026-11-27T16:30:00Z",
    source: "instagram",
    sourceDetail: "Story ad, November",
    promoCode: null,
  });
  pay(kelvin, "self-service", "2026-11-27T16:34:00Z", {
    status: "failed",
    failureReason: "Insufficient funds",
    reference: null,
  });
  pay(kelvin, "self-service", "2026-11-27T16:41:00Z", {
    status: "abandoned",
    failureReason: "Closed the payment page before confirming",
    reference: null,
  });
  db.notes.push({
    id: nextId("note"),
    userId: kelvin,
    body: "Called him on 28 Nov. He'll top up on Friday and try again.",
    by: "Bupe S.",
    at: "2026-11-28T10:15:00Z",
  });

  const ruth = user({
    name: "Ruth Chileshe",
    phone: "+260 965 318 044",
    universityId: "cbu",
    signedUpAt: "2026-11-25T11:00:00Z",
    source: "tiktok",
    sourceDetail: null,
    promoCode: null,
  });
  pay(ruth, "assisted", "2026-11-25T11:06:00Z", {
    method: "airtel-money",
    status: "failed",
    failureReason: "Request timed out: no PIN entered",
    reference: null,
  });

  const brian = user({
    name: "Brian Musonda",
    email: "brian.musonda@mail.com",
    phone: "+44 7700 900412",
    universityId: "unilus",
    signedUpAt: "2026-11-22T21:00:00Z",
    source: "facebook",
    sourceDetail: null,
    promoCode: null,
  });
  pay(brian, "international", "2026-11-22T21:10:00Z", {
    method: "card",
    status: "failed",
    failureReason: "Card declined by the bank",
    reference: null,
  });

  user({
    name: "Faith Nkandu",
    phone: "+260 961 207 733",
    universityId: "unza",
    signedUpAt: "2026-11-26T14:00:00Z",
    source: "instagram",
    sourceDetail: null,
    promoCode: null,
  });
  const emmanuel = user({
    name: "Emmanuel Phiri",
    phone: "+260 972 640 115",
    universityId: "cavendish",
    signedUpAt: "2026-11-28T09:20:00Z",
    source: "friend",
    sourceDetail: null,
    promoCode: null,
  });
  did(emmanuel, "save", "Chalala garden annex", "2026-11-28T09:40:00Z");
  user({
    name: "Grace Mutinta",
    phone: "+260 950 311 920",
    universityId: null,
    signedUpAt: "2026-11-19T18:00:00Z",
    source: "whatsapp",
    sourceDetail: "Shared in a class group",
    promoCode: null,
  });

  return db;
}

const seedDb = seed();

/* ── Store ── */
const KEY = "instayhomes-admin-users-demo";
export const useAdminDb = () => useJson<AdminDb>(KEY, seedDb);
const read = () => readJson<AdminDb>(KEY, seedDb);
const save = (db: AdminDb) => writeJson(KEY, db);
export const resetAdminDb = () => writeJson(KEY, null);

/** Every action goes into the shared activity log (area "users"). */
const log = (
  db: AdminDb,
  userId: string,
  action: string,
  summary: string,
  reason: string | null = null,
) =>
  logChange({
    area: "users",
    entityId: userId,
    entityLabel: db.users.find((u) => u.id === userId)?.name ?? userId,
    action,
    summary,
    reason,
  });

const money = (amount: number, currency: Currency) =>
  currency === "ZMW" ? `K${amount.toLocaleString()}` : `$${amount}`;

/* ── Actions (each writes to the audit log) ── */
export type GiveAccessInput = {
  plan: PlanId;
  startsAt: string;
  method: PaymentMethod;
  amount: number;
  currency: Currency;
  reference: string;
  note: string;
};

/** A real payment row marked manual, plus 30 days of access from the start date. */
export function giveAccess(userId: string, input: GiveAccessInput) {
  const db = read();
  const id = `pay-${Date.now()}`;
  db.payments.push({
    id,
    userId,
    plan: input.plan,
    amount: input.amount,
    currency: input.currency,
    method: input.method,
    channel: "manual",
    status: "succeeded",
    failureReason: null,
    reference: input.reference.trim() || null,
    promoCode: null,
    createdAt: new Date().toISOString(),
    recordedBy: getCurrentAdmin().name,
    refundedAt: null,
    refundReason: null,
    refundedBy: null,
  });
  db.subscriptions.push({
    id: `sub-${Date.now()}`,
    userId,
    paymentId: id,
    plan: input.plan,
    startsAt: input.startsAt,
    endsAt: addDays(input.startsAt, PLUS_DAYS),
    endedAt: null,
  });
  const ref = input.reference.trim() ? ` (ref ${input.reference.trim()})` : "";
  log(
    db,
    userId,
    "give-access",
    `Gave ${planOf(input.plan).name} access from ${fmtDate(input.startsAt)}, paid ${money(input.amount, input.currency)} by ${methodLabel[input.method]}${ref}`,
    input.note.trim() || null,
  );
  save(db);
}

export function extendAccess(userId: string, days: number, reason: string) {
  const db = read();
  const sub = userStatus(db, userId).current;
  if (!sub) return;
  const s = db.subscriptions.find((x) => x.id === sub.id)!;
  s.endsAt = addDays(s.endsAt, days);
  log(
    db,
    userId,
    "extend",
    `Added ${days} day${days === 1 ? "" : "s"}, access now ends ${fmtDate(s.endsAt)}`,
    reason,
  );
  save(db);
}

export function endAccess(userId: string, reason: string) {
  const db = read();
  const now = new Date().toISOString();
  db.subscriptions
    .filter((s) => s.userId === userId && isLive(s))
    .forEach((s) => (s.endedAt = now));
  log(db, userId, "end-access", "Ended access", reason);
  save(db);
}

/** Marks the payment refunded and ends the access it paid for. The money itself goes back outside the site. */
export function refundPayment(paymentId: string, reason: string) {
  const db = read();
  const p = db.payments.find((x) => x.id === paymentId);
  if (!p || p.status !== "succeeded" || p.refundedAt) return;
  const now = new Date().toISOString();
  p.refundedAt = now;
  p.refundReason = reason;
  p.refundedBy = getCurrentAdmin().name;
  db.subscriptions
    .filter((s) => s.paymentId === paymentId && !s.endedAt)
    .forEach((s) => (s.endedAt = now));
  log(
    db,
    p.userId,
    "refund",
    `Refunded ${money(p.amount, p.currency)}${p.reference ? ` (${p.reference})` : ""}`,
    reason,
  );
  save(db);
}

export function addNote(userId: string, body: string) {
  const db = read();
  db.notes.push({
    id: `note-${Date.now()}`,
    userId,
    body: body.trim(),
    by: getCurrentAdmin().name,
    at: new Date().toISOString(),
  });
  log(db, userId, "note", "Added a note");
  save(db);
}

/* ── Helpers for the Users list and the user drawer ── */

/** "29 Nov" this year, "2 Aug 2025" otherwise. */
export function fmtShortDate(iso: string, now = Date.now()) {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

/** Same as fmtShortDate, with the time. */
export function fmtShortDateTime(iso: string, now = Date.now()) {
  const time = new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${fmtShortDate(iso, now)}, ${time}`;
}

export const formatAmount = money;

/** The one thing to do next for someone in this state, or null when nothing is needed. */
export type UserAction = "give" | "extend" | "renew";
export function primaryAction(kind: UserStatusKind): UserAction | null {
  if (kind === "payment-failed" || kind === "signed-up") return "give";
  if (kind === "expiring") return "extend";
  if (kind === "expired") return "renew";
  return null;
}

/** Statuses the team should chase: they wanted to pay, or are about to run out. */
export const needsFollowUp = (kind: UserStatusKind) =>
  kind === "payment-failed" || kind === "expiring";

/**
 * The plan that matters for the list: the one they have now, else the one their latest failed
 * attempt was for ("K399 tried"), else the last one they had.
 */
export function userPlan(db: AdminDb, userId: string, status: UserStatus = userStatus(db, userId)) {
  const pays = db.payments.filter((p) => p.userId === userId);
  if (status.current) {
    const p = pays.find((x) => x.id === status.current!.paymentId);
    return {
      plan: status.current.plan,
      amount: p?.amount ?? null,
      currency: p?.currency ?? planOf(status.current.plan).currency,
      tried: false,
    };
  }
  if (status.kind === "payment-failed" && status.lastFailed) {
    const f = status.lastFailed;
    return { plan: f.plan, amount: f.amount, currency: f.currency, tried: true };
  }
  const last = pays
    .filter((p) => p.status === "succeeded")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return last
    ? { plan: last.plan, amount: last.amount, currency: last.currency, tried: false }
    : null;
}

/** WhatsApp link from a phone number, with an optional message filled in. */
export const whatsappUrl = (phone: string, text?: string) =>
  `https://wa.me/${phone.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const telUrl = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** One timeline for a person: payments (and refunds), what they did on the site, notes and team changes. */
export type HistoryGroup = "payments" | "homes" | "team";
export type HistoryItem =
  | { id: string; at: string; group: "payments"; type: "payment"; payment: Payment }
  | { id: string; at: string; group: "payments"; type: "refund"; payment: Payment }
  | { id: string; at: string; group: "homes"; type: UserActivity["kind"]; activity: UserActivity }
  | { id: string; at: string; group: "team"; type: "note"; note: AdminNote }
  | {
      id: string;
      at: string;
      group: "team";
      type: "change";
      summary: string;
      reason: string | null;
      by: string;
    };

type ChangeEntry = {
  id: string;
  at: string;
  summary: string;
  reason: string | null;
  by: string;
  action: string;
  area: string;
  entityId: string;
};

export function userHistory(db: AdminDb, changes: ChangeEntry[], userId: string): HistoryItem[] {
  const items: HistoryItem[] = [];
  for (const p of db.payments.filter((x) => x.userId === userId)) {
    items.push({ id: p.id, at: p.createdAt, group: "payments", type: "payment", payment: p });
    if (p.refundedAt)
      items.push({
        id: `${p.id}-refund`,
        at: p.refundedAt,
        group: "payments",
        type: "refund",
        payment: p,
      });
  }
  for (const a of db.activity.filter((x) => x.userId === userId))
    items.push({ id: a.id, at: a.at, group: "homes", type: a.kind, activity: a });
  for (const n of db.notes.filter((x) => x.userId === userId))
    items.push({ id: n.id, at: n.at, group: "team", type: "note", note: n });
  // Notes and refunds already show in full above; the log line for them would only repeat it.
  for (const e of changes.filter(
    (x) =>
      x.area === "users" && x.entityId === userId && x.action !== "note" && x.action !== "refund",
  )) {
    items.push({
      id: e.id,
      at: e.at,
      group: "team",
      type: "change",
      summary: e.summary,
      reason: e.reason,
      by: e.by,
    });
  }
  return items.sort((a, b) => b.at.localeCompare(a.at));
}

const csvCell = (v: string | number | null | undefined) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** The rows of the Users list as CSV, for a spreadsheet. */
export function usersToCsv(
  db: AdminDb,
  userIds: string[],
  universityName: (id: string | null) => string = (id) => id ?? "",
) {
  const head = [
    "Name",
    "Phone",
    "Email",
    "University",
    "Status",
    "Days left",
    "Access ends",
    "Plan",
    "Paid ZMW",
    "Paid USD",
    "Came from",
    "Source detail",
    "Promo code",
    "Signed up",
  ];
  const lines = userIds.flatMap((id) => {
    const u = db.users.find((x) => x.id === id);
    if (!u) return [];
    const s = userStatus(db, id);
    const t = userTotals(db, id);
    const plan = userPlan(db, id, s);
    return [
      [
        u.name,
        u.phone,
        u.email,
        universityName(u.universityId),
        statusLabel[s.kind],
        s.current ? s.daysLeft : "",
        s.current?.endsAt ?? "",
        plan ? planOf(plan.plan).name : "",
        t.ZMW,
        t.USD,
        sourceLabel[u.source],
        u.sourceDetail,
        u.promoCode,
        u.signedUpAt.slice(0, 10),
      ]
        .map(csvCell)
        .join(","),
    ];
  });
  return [head.join(","), ...lines].join("\n");
}
