// Admin data for Users: payments and subscriptions are read from the database, while other data
// and manual access grants remain in this browser until their database workflows are connected.
import { useEffect, useMemo } from "react";
import { readJson, useJson, writeJson } from "@/lib/store";
import { plans, PLUS_DAYS, type PlanId } from "@/lib/plus";
import { logChange, refreshAuditLog } from "@/lib/admin-audit";
import { getCurrentAdmin } from "@/lib/admin-team";
import { dbConfigured } from "@/lib/db/client";

/* ── Table shapes ── */
export type Source =
  | "instagram"
  | "tiktok"
  | "facebook"
  | "whatsapp"
  | "sms"
  | "google"
  | "friend"
  | "promo"
  | "other";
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
  homeId?: string;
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

/** How many different students opened a chat with the landlord of any of these homes. */
export const studentsWhoContacted = (db: Pick<AdminDb, "activity">, homeIds: readonly string[]) =>
  new Set(
    db.activity
      .filter((a) => a.kind === "contact" && a.homeId !== undefined && homeIds.includes(a.homeId))
      .map((a) => a.userId),
  ).size;

/* ── Labels ── */
export const sourceLabel: Record<Source, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  sms: "SMS",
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

const planOf = (id: PlanId) => plans.find((p) => p.id === id)!;

/** Nothing is stored until the team records a payment: the Users list starts empty. */
export const emptyAdminDb = (): AdminDb => ({
  users: [],
  payments: [],
  subscriptions: [],
  notes: [],
  activity: [],
});
const EMPTY_DB: AdminDb = emptyAdminDb();

/* ── Store ── */
const KEY = "instayhomes-admin-users";
const REAL_KEY = "instayhomes-admin-real-payments";
let realLoadedAt = 0;
/** Pulls the real payments (written after Lenco confirms) into the admin store, at most every 30s. */
function syncRealPayments() {
  if (typeof window === "undefined" || Date.now() - realLoadedAt < 30_000) return;
  realLoadedAt = Date.now();
  void import("@/lib/db/admin-payments")
    .then((m) => m.fetchRealPaymentsFn())
    .then((real) => writeJson(REAL_KEY, real))
    .catch(() => {
      realLoadedAt = 0; // not an admin yet, or offline: try again on the next render
    });
}

/**
 * The admin data: real payments, their payers and landlord chats from the database, plus what is
 * still kept in this browser (notes, manual entries). Real rows win over local ones with the same id.
 */
export function useAdminDb(): AdminDb {
  const local = useJson<AdminDb>(KEY, EMPTY_DB);
  // `activity` is missing from a copy this browser saved before landlord chats were loaded.
  const real = useJson<
    | (Pick<AdminDb, "users" | "payments" | "subscriptions"> & Partial<Pick<AdminDb, "activity">>)
    | null
  >(REAL_KEY, null);
  useEffect(syncRealPayments, []);
  return useMemo(() => {
    if (!real) return local;
    const merge = <T extends { id: string }>(a: T[], b: T[]) => {
      const ids = new Set(b.map((x) => x.id));
      return [...b, ...a.filter((x) => !ids.has(x.id))];
    };
    return {
      ...local,
      users: merge(local.users, real.users),
      payments: merge(local.payments, real.payments),
      subscriptions: merge(local.subscriptions, real.subscriptions),
      activity: merge(local.activity, real.activity ?? []),
    };
  }, [local, real]);
}
const read = () => readJson<AdminDb>(KEY, EMPTY_DB);
const save = (db: AdminDb) => writeJson(KEY, db);
export const resetAdminDb = () => writeJson(KEY, null);
/** Tests only: replaces the stored users, payments and so on. The app never calls this. */
export const setAdminDbForTests = (db: AdminDb) => writeJson(KEY, db);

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

export type GiveAccessResult =
  { ok: true; endsAt: string; warning: string | null } | { ok: false; error: string };

/** Fetches the real payments again now, so a change the team just made shows straight away. */
async function refreshRealPayments() {
  try {
    const m = await import("@/lib/db/admin-payments");
    writeJson(REAL_KEY, await m.fetchRealPaymentsFn());
    realLoadedAt = Date.now();
  } catch {
    realLoadedAt = 0; // the next render tries again
  }
}

/**
 * A real payment row marked manual, plus 30 days of access. With the database connected, both are
 * saved there (the site checks access in the database), and the activity log entry is written
 * only once they are saved. Without it (local preview), they stay in this browser.
 */
export async function giveAccess(
  userId: string,
  input: GiveAccessInput,
): Promise<GiveAccessResult> {
  const ref = input.reference.trim() ? ` (ref ${input.reference.trim()})` : "";
  const summary = `Gave ${planOf(input.plan).name} access from ${fmtDate(input.startsAt)}, paid ${money(input.amount, input.currency)} by ${methodLabel[input.method]}${ref}`;

  if (dbConfigured) {
    try {
      const { grantManualAccessFn } = await import("@/lib/db/admin-payments");
      const result = await grantManualAccessFn({
        data: {
          userId,
          plan: input.plan,
          amount: input.amount,
          currency: input.currency,
          method: input.method,
          reference: input.reference,
          startsAt: input.startsAt,
          note: input.note,
          summary,
        },
      });
      if (!result.ok) return result;
      await refreshRealPayments();
      refreshAuditLog();
      return { ok: true, endsAt: result.endsAt.slice(0, 10), warning: result.warning };
    } catch (e) {
      return {
        ok: false,
        error:
          e instanceof Error && e.message
            ? `No access was given. ${e.message}`
            : "No access was given. Something went wrong.",
      };
    }
  }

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
  const endsAt = addDays(input.startsAt, PLUS_DAYS);
  db.subscriptions.push({
    id: `sub-${Date.now()}`,
    userId,
    paymentId: id,
    plan: input.plan,
    startsAt: input.startsAt,
    endsAt,
    endedAt: null,
  });
  log(db, userId, "give-access", summary, input.note.trim() || null);
  save(db);
  return { ok: true, endsAt, warning: null };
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

export async function endAccess(userId: string, reason: string) {
  if (dbConfigured) {
    try {
      const { revokePaidAccessFn } = await import("@/lib/db/admin-payments");
      const result = await revokePaidAccessFn({ data: { userId, reason } });
      if (!result.ok) return result;
      const local = read();
      local.subscriptions
        .filter((sub) => sub.userId === userId && isLive(sub))
        .forEach((sub) => (sub.endedAt = result.endedAt));
      save(local);
      const real = readJson<Pick<AdminDb, "users" | "payments" | "subscriptions"> | null>(
        REAL_KEY,
        null,
      );
      if (real) {
        const endedIds = new Set(result.subscriptionIds);
        writeJson(REAL_KEY, {
          ...real,
          subscriptions: real.subscriptions.map((sub) =>
            endedIds.has(sub.id) ? { ...sub, endedAt: result.endedAt } : sub,
          ),
        });
      }
      return { ok: true as const };
    } catch (e) {
      return {
        ok: false as const,
        error: e instanceof Error && e.message ? e.message : "Something went wrong.",
      };
    }
  }

  const db = read();
  const now = new Date().toISOString();
  db.subscriptions
    .filter((s) => s.userId === userId && isLive(s))
    .forEach((s) => (s.endedAt = now));
  log(db, userId, "end-access", "Ended access", reason);
  save(db);
  return { ok: true as const };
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
