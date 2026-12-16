// Admin data for Finance: the expenses table (money out) plus the sums the Finance pages
// show. Money in is read from the `payments` table in src/lib/admin-users.ts. Expenses live in
// the database (src/lib/db/expenses.ts); this file keeps a client cache of them so the pages keep
// their synchronous API. Without Supabase env vars (tests, plain previews) the cache starts empty
// and stays in memory. Kwacha and dollars are never added together.
import { createCache } from "@/lib/admin-cache";
import {
  createExpenseFn,
  deleteExpenseFn,
  fetchExpenseReceipt,
  fetchExpenses,
  updateExpenseFn,
} from "@/lib/db/expenses";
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
/** Today (UTC), the last day the Finance pickers and charts reach. */
export const TODAY = new Date().toISOString().slice(0, 10);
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
/** "YYYY-MM" shifted by a number of months (negative goes back). */
export function addMonths(month: string, n: number): string {
  const [y, m] = month.slice(0, 7).split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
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
  | "ads"
  | "partner-payout"
  | "staff"
  | "transport"
  | "meals"
  | "merchandise"
  | "hosting"
  | "office"
  | "fees"
  | "other";
export const categoryLabel: Record<ExpenseCategory, string> = {
  ads: "Ads and promotion",
  "partner-payout": "Influencer or partner payout",
  staff: "Staff and allowances",
  transport: "Transport",
  meals: "Meals and food",
  merchandise: "Merchandise and branding",
  hosting: "Hosting and tools",
  office: "Office and supplies",
  fees: "Fees, licences and charges",
  other: "Other",
};
export const expenseCategories = Object.keys(categoryLabel) as ExpenseCategory[];

export type Expense = {
  id: string;
  date: string; // YYYY-MM-DD, when the money went out
  category: ExpenseCategory;
  amount: number;
  currency: Currency;
  note: string;
  /** What it was for, e.g. "Landlord visits". Null when it's a one-off. */
  project: string | null;
  /** Who paid. Null means the business paid; a name means a team member paid themselves. */
  paidBy: string | null;
  /** The photo itself is read one at a time with `loadReceipt`. */
  hasReceipt: boolean;
  source: Source | null; // the traffic source it paid for (counts as ad spend)
  campaign: string | null; // matches a user's `sourceDetail`, e.g. "Story ad, November"
  partnerId: string | null; // the partner it was paid to (counts as a payout)
  createdAt: string;
  createdBy: string;
  updatedAt: string | null;
  updatedBy?: string | null;
};
export type ExpenseInput = Pick<
  Expense,
  | "date"
  | "category"
  | "amount"
  | "currency"
  | "note"
  | "project"
  | "paidBy"
  | "source"
  | "campaign"
  | "partnerId"
> & {
  /** A data URL to set, null to remove, undefined to leave the saved one as it is. */
  receipt?: string | null | undefined;
};
/** Shown for an expense the business paid (paidBy is null). */
export const BUSINESS_PAID = "Instay";
export const paidByLabel = (e: Pick<Expense, "paidBy">) => e.paidBy ?? BUSINESS_PAID;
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
  "For",
  "Paid by",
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
        e.project,
        paidByLabel(e),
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
export const RECEIPT_WARN_BYTES = 8 * 1024 * 1024;
/** Longest receipt data URL the database takes (about 2 MB of photo). */
export const MAX_RECEIPT_CHARS = 3_000_000;
export const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });

/**
 * Browser only: shrinks a receipt photo to at most 1600px on its long side as a JPEG data URL,
 * so it's small enough to keep in the database. Falls back to the original file.
 */
export async function receiptDataUrl(file: File): Promise<string> {
  if (typeof createImageBitmap === "function" && typeof document !== "undefined") {
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bmp.width * scale));
      canvas.height = Math.max(1, Math.round(bmp.height * scale));
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
        bmp.close?.();
        return canvas.toDataURL("image/jpeg", 0.82);
      }
    } catch {
      // Not an image the browser can draw: keep the file as it is.
    }
  }
  return readFileAsDataUrl(file);
}

const receipts = new Map<string, string | null>();
/** One expense's receipt photo, fetched once and kept for this visit. */
export async function loadReceipt(id: string): Promise<string | null> {
  if (receipts.has(id)) return receipts.get(id)!;
  const r = await fetchExpenseReceipt({ data: { id } });
  receipts.set(id, r);
  return r;
}

/* ── Store ── */
const cache = createCache<Expense[]>({
  seed: [],
  empty: [],
  load: () => fetchExpenses(),
  what: "expenses",
});
export const useExpenses = () => cache.use((s) => s);
export const readExpenses = () => cache.read();
export const resetExpenses = () => cache.reset();
/** Tests only: replaces the cached expenses. The app never calls this. */
export const setExpensesForTests = (rows: Expense[]) => cache.publish(rows);

export const expenseLabel = (e: Pick<Expense, "category" | "amount" | "currency" | "date">) =>
  `${categoryLabel[e.category]}, ${money(e.amount, e.currency)} on ${fmtDay(e.date)}`;

const clean = (input: ExpenseInput): ExpenseInput => ({
  ...input,
  amount: round2(input.amount),
  note: input.note.trim(),
  project: input.project?.trim() || null,
  paidBy: input.paidBy?.trim() || null,
  campaign: input.source ? input.campaign?.trim() || null : null,
});
export function validateExpense(input: ExpenseInput): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return "Pick the date the money went out.";
  if (!Number.isFinite(input.amount) || input.amount <= 0) return "Enter an amount above zero.";
  if (!input.note.trim()) return "Add a short note so the team knows what it was for.";
  if (input.note.trim().length > 500) return "Keep the note under 500 characters.";
  if ((input.project?.trim().length ?? 0) > 80) return 'Keep "For" under 80 characters.';
  if ((input.paidBy?.trim().length ?? 0) > 80)
    return "Keep the name of who paid under 80 characters.";
  if (input.receipt && input.receipt.length > MAX_RECEIPT_CHARS)
    return "That receipt photo is too big. Take a screenshot of it or use a smaller photo.";
  return null;
}

/** Projects ("For") used before, most used first, for the form's suggestions. */
export function usedProjects(expenses: Expense[]): string[] {
  const n = new Map<string, number>();
  expenses.forEach((e) => e.project && n.set(e.project, (n.get(e.project) ?? 0) + 1));
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([p]) => p);
}

/** Team members who paid for something themselves, most recent first. */
export function usedPayers(expenses: Expense[]): string[] {
  return [...new Set(expenses.flatMap((e) => (e.paidBy ? [e.paidBy] : [])))];
}

const newestFirst = (rows: Expense[]) =>
  [...rows].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

let counter = 0;
/** Adds an expense: shown at once, then saved to the database. */
export function addExpense(input: ExpenseInput, opts: { log?: boolean } = {}): Expense {
  const c = clean(input);
  const e: Expense = {
    date: c.date,
    category: c.category,
    amount: c.amount,
    currency: c.currency,
    note: c.note,
    project: c.project,
    paidBy: c.paidBy,
    hasReceipt: Boolean(c.receipt),
    source: c.source,
    campaign: c.campaign,
    partnerId: c.partnerId,
    id: `exp-${Date.now()}-${++counter}`,
    createdAt: new Date().toISOString(),
    createdBy: getCurrentAdmin().name,
    updatedAt: null,
  };
  if (c.receipt) receipts.set(e.id, c.receipt);
  cache.publish(newestFirst([e, ...readExpenses()]));
  cache.persist(
    () => createExpenseFn({ data: { id: e.id, input: { ...c, receipt: c.receipt ?? null } } }),
    cache.publish,
  );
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
  const c = clean(input);
  const next: Expense = {
    ...old,
    date: c.date,
    category: c.category,
    amount: c.amount,
    currency: c.currency,
    note: c.note,
    project: c.project,
    paidBy: c.paidBy,
    source: c.source,
    campaign: c.campaign,
    partnerId: c.partnerId,
    hasReceipt: c.receipt === undefined ? old.hasReceipt : Boolean(c.receipt),
    updatedAt: new Date().toISOString(),
    updatedBy: getCurrentAdmin().name,
  };
  if (c.receipt !== undefined) receipts.set(id, c.receipt);
  cache.publish(newestFirst(rows.map((e) => (e.id === id ? next : e))));
  cache.persist(() => updateExpenseFn({ data: { id, input: c } }), cache.publish);
  const changes: string[] = [];
  if (old.date !== next.date) changes.push(`date ${old.date} to ${next.date}`);
  if (old.category !== next.category)
    changes.push(`category ${categoryLabel[old.category]} to ${categoryLabel[next.category]}`);
  if (old.amount !== next.amount || old.currency !== next.currency)
    changes.push(
      `amount ${money(old.amount, old.currency)} to ${money(next.amount, next.currency)}`,
    );
  if (old.note !== next.note) changes.push("note");
  if (old.project !== next.project) changes.push(`for ${next.project ?? "nothing"}`);
  if (old.paidBy !== next.paidBy) changes.push(`paid by ${paidByLabel(next)}`);
  if (c.receipt !== undefined && old.hasReceipt !== next.hasReceipt)
    changes.push(next.hasReceipt ? "receipt photo" : "removed the receipt photo");
  else if (c.receipt) changes.push("receipt photo");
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
  receipts.delete(id);
  cache.publish(rows.filter((x) => x.id !== id));
  cache.persist(() => deleteExpenseFn({ data: { id } }), cache.publish);
  logChange({
    area: "finance",
    entityId: id,
    entityLabel: expenseLabel(e),
    action: "delete",
    summary: `Deleted an expense: ${expenseLabel(e)} (${e.note})`,
    reason,
  });
}
