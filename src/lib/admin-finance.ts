// DEMO admin data for Finance: the expenses table (money out) plus the sums the Finance pages
// show. Money in is read from the `payments` table in src/lib/admin-users.ts. Expenses are
// kept in this browser only. When Lovable's database is connected, swap `useExpenses` and the
// actions below for real queries; every sum here is a plain function over rows, so it works
// the same on database rows. Kwacha and dollars are never added together.
import { readJson, readRaw, useJson, writeJson } from "@/lib/store";
import { plans, type PlanId } from "@/lib/plus";
import { logChange } from "@/lib/admin-audit";
import { getCurrentAdmin } from "@/lib/admin-team";
import {
  methodLabel,
  sourceLabel,
  type AdminDb,
  type Currency,
  type Payment,
  type PaymentMethod,
  type Source,
} from "@/lib/admin-users";

/* ── Money ── */
export type PerCurrency = Record<Currency, number>;
export const currencies: Currency[] = ["ZMW", "USD"];
export const zero = (): PerCurrency => ({ ZMW: 0, USD: 0 });
export const round2 = (n: number) => Math.round(n * 100) / 100;
const add = (a: PerCurrency, currency: Currency, amount: number) => {
  a[currency] = round2(a[currency] + amount);
};
export const minus = (a: PerCurrency, b: PerCurrency): PerCurrency => ({
  ZMW: round2(a.ZMW - b.ZMW),
  USD: round2(a.USD - b.USD),
});
export const isZero = (a: PerCurrency) => a.ZMW === 0 && a.USD === 0;

/** K1,250 or $50, with up to 2 decimals. */
export const money = (amount: number, currency: Currency) => {
  const s = Math.abs(amount).toLocaleString("en-US", { maximumFractionDigits: 2 });
  return `${amount < 0 ? "-" : ""}${currency === "ZMW" ? "K" : "$"}${s}`;
};
/** "K1,045 · $92.50", leaving out a currency that is zero (shows "K0" when both are). */
export const moneyBoth = (a: PerCurrency) => {
  const parts = currencies.filter((c) => a[c] !== 0).map((c) => money(a[c], c));
  return parts.length ? parts.join(" · ") : money(0, "ZMW");
};

/* ── Dates ── */
export type Range = { from: string | null; to: string | null }; // YYYY-MM-DD, inclusive; null = open
export const ALL_TIME: Range = { from: null, to: null };
export const TODAY = "2026-11-29"; // DEMO: the sample data's "today"
export const inRange = (dateOrIso: string, r: Range) => {
  const d = dateOrIso.slice(0, 10);
  return (!r.from || d >= r.from) && (!r.to || d <= r.to);
};
const lastDay = (month: string) => {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
export const monthRange = (month: string): Range => ({
  from: `${month}-01`,
  to: `${month}-${String(lastDay(month)).padStart(2, "0")}`,
});
/** "YYYY-MM" from `from` to `to`, both included. */
export function monthsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  let [y, m] = from.slice(0, 7).split("-").map(Number) as [number, number];
  const end = to.slice(0, 7);
  for (let i = 0; i < 240; i++) {
    const cur = `${y}-${String(m).padStart(2, "0")}`;
    if (cur > end) break;
    out.push(cur);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}
export const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
export const rangeLabel = (r: Range) =>
  !r.from && !r.to
    ? "All time"
    : `${r.from ? fmtDay(r.from) : "the start"} to ${r.to ? fmtDay(r.to) : "today"}`;
export const fmtDay = (d: string) =>
  new Date(`${d.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

/* ── Money in (reads payments) ── */
/** Counts as revenue: it went through and was not refunded. */
export const isRevenue = (p: Payment) => p.status === "succeeded" && !p.refundedAt;
export const planPrice = (plan: PlanId) => plans.find((p) => p.id === plan)?.amount ?? 0;
/** What the promo code took off: list price minus what they paid. Zero without a code. */
export const discountOf = (p: Payment) =>
  p.promoCode ? Math.max(0, round2(planPrice(p.plan) - p.amount)) : 0;

export type MoneyIn = {
  gross: PerCurrency; // every successful payment, refunded or not
  refunds: PerCurrency; // successful payments later refunded
  net: PerCurrency; // gross minus refunds: the revenue
  discounts: PerCurrency; // promo discounts on payments that still count (not refunded)
  paid: number;
  refunded: number;
  withPromo: number;
  failed: number;
  abandoned: number;
};
export function moneyIn(payments: Payment[]): MoneyIn {
  const t: MoneyIn = {
    gross: zero(),
    refunds: zero(),
    net: zero(),
    discounts: zero(),
    paid: 0,
    refunded: 0,
    withPromo: 0,
    failed: 0,
    abandoned: 0,
  };
  for (const p of payments) {
    if (p.status === "failed") {
      t.failed++;
      continue;
    }
    if (p.status === "abandoned") {
      t.abandoned++;
      continue;
    }
    t.paid++;
    add(t.gross, p.currency, p.amount);
    if (p.refundedAt) {
      t.refunded++;
      add(t.refunds, p.currency, p.amount);
      continue;
    }
    if (p.promoCode) {
      t.withPromo++;
      add(t.discounts, p.currency, discountOf(p));
    }
  }
  t.net = minus(t.gross, t.refunds);
  return t;
}

export type PaymentFilter = {
  range: Range;
  plan: PlanId | "all";
  method: PaymentMethod | "all";
  promo: string; // "all", "none" or a code
  source: Source | "all";
  channel: "all" | "online" | "manual";
  includeFailed: boolean; // failed and abandoned attempts
};
export const defaultPaymentFilter: PaymentFilter = {
  range: ALL_TIME,
  plan: "all",
  method: "all",
  promo: "all",
  source: "all",
  channel: "all",
  includeFailed: false,
};

/** Newest first. The traffic source is the paying user's `source`. */
export function filterPayments(
  db: Pick<AdminDb, "users" | "payments">,
  f: Partial<PaymentFilter> = {},
): Payment[] {
  const o = { ...defaultPaymentFilter, ...f };
  const sourceOf = new Map(db.users.map((u) => [u.id, u.source]));
  return db.payments
    .filter(
      (p) =>
        inRange(p.createdAt, o.range) &&
        (o.includeFailed || p.status === "succeeded") &&
        (o.plan === "all" || p.plan === o.plan) &&
        (o.method === "all" || p.method === o.method) &&
        (o.promo === "all" || (o.promo === "none" ? !p.promoCode : p.promoCode === o.promo)) &&
        (o.source === "all" || sourceOf.get(p.userId) === o.source) &&
        (o.channel === "all" || p.channel === o.channel),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export type Breakdown<K extends string> = {
  key: K;
  label: string;
  count: number;
  net: PerCurrency;
};
function breakdown<K extends string>(
  payments: Payment[],
  keyOf: (p: Payment) => K,
  labelOf: (k: K) => string,
): Breakdown<K>[] {
  const rows = new Map<K, Breakdown<K>>();
  for (const p of payments.filter(isRevenue)) {
    const k = keyOf(p);
    const r = rows.get(k) ?? { key: k, label: labelOf(k), count: 0, net: zero() };
    r.count++;
    add(r.net, p.currency, p.amount);
    rows.set(k, r);
  }
  return [...rows.values()].sort((a, b) => b.count - a.count);
}
export const revenueByPlan = (payments: Payment[]) =>
  breakdown(
    payments,
    (p) => p.plan,
    (k) => plans.find((p) => p.id === k)?.name ?? k,
  );
export function revenueBySource(db: Pick<AdminDb, "users">, payments: Payment[]) {
  const sourceOf = new Map(db.users.map((u) => [u.id, u.source]));
  return breakdown(
    payments,
    (p) => sourceOf.get(p.userId) ?? "other",
    (k) => sourceLabel[k],
  );
}

/* ── Money out (expenses table) ── */
export type ExpenseCategory =
  "ads" | "partner-payout" | "staff" | "hosting" | "transport" | "other";
export const categoryLabel: Record<ExpenseCategory, string> = {
  ads: "Ads",
  "partner-payout": "Influencer or partner payout",
  staff: "Staff",
  hosting: "Hosting and tools",
  transport: "Transport for viewings",
  other: "Other",
};

export type Expense = {
  id: string;
  date: string; // YYYY-MM-DD, when the money went out
  category: ExpenseCategory;
  amount: number;
  currency: Currency;
  note: string;
  receipt: string | null; // DEMO: an image data URL. Real database: a file in storage, keep the path here.
  source: Source | null; // the traffic source it paid for (counts as ad spend)
  campaign: string | null; // matches a user's `sourceDetail`, e.g. "Story ad, November"
  partnerId: string | null; // the partner it was paid to (counts as a payout)
  createdAt: string;
  createdBy: string;
  updatedAt: string | null;
};
export type ExpenseInput = Pick<
  Expense,
  | "date"
  | "category"
  | "amount"
  | "currency"
  | "note"
  | "receipt"
  | "source"
  | "campaign"
  | "partnerId"
>;

export const expensesIn = (expenses: Expense[], r: Range) =>
  expenses
    .filter((e) => inRange(e.date, r))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
export function expenseTotals(expenses: Expense[]): PerCurrency {
  const t = zero();
  expenses.forEach((e) => add(t, e.currency, e.amount));
  return t;
}
export function expensesByCategory(expenses: Expense[]) {
  return (Object.keys(categoryLabel) as ExpenseCategory[])
    .map((c) => ({
      key: c,
      label: categoryLabel[c],
      total: expenseTotals(expenses.filter((e) => e.category === c)),
    }))
    .filter((r) => !isZero(r.total));
}
/** Revenue minus money out, per currency. */
export const profit = (payments: Payment[], expenses: Expense[]) =>
  minus(moneyIn(payments).net, expenseTotals(expenses));

export type MonthRow = { month: string; in: PerCurrency; out: PerCurrency; profit: PerCurrency };
/** Revenue (by payment date) and expenses (by expense date) for each month. */
export function monthly(payments: Payment[], expenses: Expense[], months: string[]): MonthRow[] {
  return months.map((m) => {
    const r = monthRange(m);
    const i = moneyIn(payments.filter((p) => inRange(p.createdAt, r))).net;
    const o = expenseTotals(expenses.filter((e) => inRange(e.date, r)));
    return { month: m, in: i, out: o, profit: minus(i, o) };
  });
}
/** Every month from the first payment or expense to `to`. */
export function dataMonths(payments: Payment[], expenses: Expense[], to = TODAY) {
  const first =
    [...payments.map((p) => p.createdAt.slice(0, 10)), ...expenses.map((e) => e.date)].sort()[0] ??
    to;
  return monthsBetween(first, to);
}

/* ── CSV for the accountant ── */
const cell = (v: string | number | null | undefined) => {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return String(v);
  // A leading = + - @ would run as a formula in Excel.
  const s = /^[=+\-@]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = (rows: (string | number | null | undefined)[][]) =>
  rows.map((r) => r.map(cell).join(",")).join("\r\n");

export const csvHeader = [
  "Type",
  "Date",
  "Reference",
  "Who or what",
  "Plan or category",
  "Method",
  "Channel",
  "Currency",
  "Amount",
  "Refunded on",
  "Refund reason",
  "Promo code",
  "Discount",
  "Source",
  "Partner",
  "Note",
];

/**
 * Successful payments (refunds marked) and, if allowed, expenses dated in the range.
 * Amounts are positive; the Type column says which way the money went.
 */
export function financeCsv(
  db: Pick<AdminDb, "users" | "payments">,
  expenses: Expense[],
  range: Range,
  opts: { includeExpenses: boolean; partnerName?: (id: string) => string },
): string {
  const users = new Map(db.users.map((u) => [u.id, u]));
  const rows: (string | number | null)[][] = [csvHeader];
  for (const p of filterPayments(db, { range }).reverse()) {
    const u = users.get(p.userId);
    rows.push([
      p.refundedAt ? "Payment (refunded)" : "Payment",
      p.createdAt.slice(0, 10),
      p.reference ?? p.id,
      u?.name ?? p.userId,
      plans.find((x) => x.id === p.plan)?.name ?? p.plan,
      methodLabel[p.method],
      p.channel,
      p.currency,
      p.amount,
      p.refundedAt?.slice(0, 10) ?? null,
      p.refundReason,
      p.promoCode,
      p.promoCode ? discountOf(p) : null,
      u ? sourceLabel[u.source] : null,
      null,
      null,
    ]);
  }
  if (opts.includeExpenses) {
    for (const e of expensesIn(expenses, range).reverse()) {
      rows.push([
        "Expense",
        e.date,
        e.id,
        e.note,
        categoryLabel[e.category],
        null,
        null,
        e.currency,
        e.amount,
        null,
        null,
        null,
        null,
        e.source ? sourceLabel[e.source] : null,
        e.partnerId ? (opts.partnerName?.(e.partnerId) ?? e.partnerId) : null,
        e.campaign,
      ]);
    }
  }
  return toCsv(rows);
}

/** Browser only: saves the text as a .csv file. The BOM makes Excel read it as UTF-8. */
export function downloadCsv(filename: string, csv: string) {
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ── Receipts ── */
export const RECEIPT_WARN_BYTES = 1024 * 1024;
export const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });

/* ── Sample rows ── */
const ex = (
  id: string,
  date: string,
  category: ExpenseCategory,
  amount: number,
  currency: Currency,
  note: string,
  extra: Partial<Expense> = {},
): Expense => ({
  id,
  date,
  category,
  amount,
  currency,
  note,
  receipt: null,
  source: null,
  campaign: null,
  partnerId: null,
  createdAt: `${date}T12:00:00Z`,
  createdBy: "Mwansa K.",
  updatedAt: null,
  ...extra,
});
export const seedExpenses: Expense[] = [
  ex("exp-1", "2026-08-01", "hosting", 25, "USD", "Website hosting, August"),
  ex("exp-2", "2026-08-05", "ads", 500, "ZMW", "Facebook boost, welcome week", {
    source: "facebook",
  }),
  ex("exp-3", "2026-09-01", "hosting", 25, "USD", "Website hosting, September"),
  ex("exp-4", "2026-10-01", "hosting", 25, "USD", "Website hosting, October"),
  ex("exp-5", "2026-10-03", "other", 300, "ZMW", "Printing UNZA posters", {
    source: "promo",
    campaign: "UNZA Students' Union poster",
    partnerId: "partner-unza-su",
  }),
  ex("exp-6", "2026-10-31", "staff", 1500, "ZMW", "Bupe, October allowance"),
  ex("exp-7", "2026-11-01", "hosting", 25, "USD", "Website hosting, November"),
  ex("exp-8", "2026-11-04", "ads", 1200, "ZMW", "Instagram story ads, November", {
    source: "instagram",
    campaign: "Story ad, November",
  }),
  ex("exp-9", "2026-11-10", "ads", 20, "USD", "Google search ads", { source: "google" }),
  ex("exp-10", "2026-11-14", "transport", 150, "ZMW", "Taxi to Kabulonga viewing with Bwalya"),
  ex("exp-11", "2026-11-20", "partner-payout", 60, "ZMW", "Mwila, first payout", {
    source: "tiktok",
    campaign: "Mwila's video",
    partnerId: "partner-mwila",
  }),
  ex("exp-12", "2026-11-28", "staff", 1500, "ZMW", "Bupe, November allowance"),
];

/* ── Store ── */
const KEY = "instayhomes-admin-expenses-demo";
export const useExpenses = () => useJson<Expense[]>(KEY, seedExpenses);
export const readExpenses = () => readJson<Expense[]>(KEY, seedExpenses);
/** False when the browser refused to save (usually a receipt photo too big for storage). */
function save(rows: Expense[]) {
  const json = JSON.stringify(rows);
  writeJson(KEY, rows);
  return readRaw(KEY) === json;
}
export const resetExpenses = () => writeJson(KEY, null);

export const expenseLabel = (e: Pick<Expense, "category" | "amount" | "currency" | "date">) =>
  `${categoryLabel[e.category]}, ${money(e.amount, e.currency)} on ${fmtDay(e.date)}`;

const clean = (input: ExpenseInput): ExpenseInput => ({
  ...input,
  amount: round2(input.amount),
  note: input.note.trim(),
  campaign: input.campaign?.trim() || null,
});
export function validateExpense(input: ExpenseInput): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return "Pick the date the money went out.";
  if (!Number.isFinite(input.amount) || input.amount <= 0) return "Enter an amount above zero.";
  if (!input.note.trim()) return "Add a short note so the team knows what it was for.";
  return null;
}

let counter = 0;
/** Returns the new expense, or null if it could not be saved. */
export function addExpense(input: ExpenseInput, opts: { log?: boolean } = {}): Expense | null {
  const rows = readExpenses();
  const e: Expense = {
    ...clean(input),
    id: `exp-${Date.now()}-${++counter}`,
    createdAt: new Date().toISOString(),
    createdBy: getCurrentAdmin().name,
    updatedAt: null,
  };
  if (!save([e, ...rows])) return null;
  if (opts.log !== false)
    logChange({
      area: "finance",
      entityId: e.id,
      entityLabel: expenseLabel(e),
      action: "create",
      summary: `Added an expense: ${expenseLabel(e)} (${e.note})`,
    });
  return e;
}

export function updateExpense(id: string, input: ExpenseInput): boolean {
  const rows = readExpenses();
  const old = rows.find((e) => e.id === id);
  if (!old) return false;
  const next: Expense = { ...old, ...clean(input), updatedAt: new Date().toISOString() };
  if (!save(rows.map((e) => (e.id === id ? next : e)))) return false;
  const changes: string[] = [];
  if (old.date !== next.date) changes.push(`date ${old.date} to ${next.date}`);
  if (old.category !== next.category)
    changes.push(`category ${categoryLabel[old.category]} to ${categoryLabel[next.category]}`);
  if (old.amount !== next.amount || old.currency !== next.currency)
    changes.push(
      `amount ${money(old.amount, old.currency)} to ${money(next.amount, next.currency)}`,
    );
  if (old.note !== next.note) changes.push("note");
  if (old.receipt !== next.receipt)
    changes.push(next.receipt ? "receipt photo" : "removed the receipt photo");
  if (old.source !== next.source || old.campaign !== next.campaign) changes.push("traffic source");
  if (old.partnerId !== next.partnerId) changes.push("partner");
  logChange({
    area: "finance",
    entityId: id,
    entityLabel: expenseLabel(next),
    action: "update",
    summary: `Edited an expense${changes.length ? `: ${changes.join(", ")}` : ""}`,
  });
  return true;
}

export function deleteExpense(id: string, reason: string) {
  const rows = readExpenses();
  const e = rows.find((x) => x.id === id);
  if (!e) return;
  save(rows.filter((x) => x.id !== id));
  logChange({
    area: "finance",
    entityId: id,
    entityLabel: expenseLabel(e),
    action: "delete",
    summary: `Deleted an expense: ${expenseLabel(e)} (${e.note})`,
    reason,
  });
}
