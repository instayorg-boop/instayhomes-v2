// DEMO admin data for Partners (the partners table): influencers, student unions and campus
// reps who share promo codes. What we owe them is worked out from their codes' payments and
// the payouts already recorded as expenses. Kept in this browser; when Lovable's database is
// connected, swap `usePartners` and the actions below for real queries.
import { readJson, useJson, writeJson } from "@/lib/store";
import { logChange } from "@/lib/admin-audit";
import { promos } from "@/lib/admin-sample";
import type { Currency, Payment } from "@/lib/admin-users";
import {
  addExpense,
  isRevenue,
  money,
  moneyBoth,
  minus,
  round2,
  zero,
  type Breakdown,
  type Expense,
  type PerCurrency,
} from "@/lib/admin-finance";

export type PayoutRule =
  | { kind: "per-signup"; amount: number } // Kwacha per paying subscriber who used their code
  | { kind: "percent"; percent: number } // of the revenue from their codes, in each currency
  | { kind: "none" };

export type Partner = {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  promoCodes: string[]; // a code belongs to one partner at most
  rule: PayoutRule;
  notes: string;
  createdAt: string;
};
export type PartnerInput = Pick<
  Partner,
  "name" | "contactName" | "phone" | "email" | "promoCodes" | "rule" | "notes"
>;

export const ruleLabel = (r: PayoutRule) =>
  r.kind === "per-signup"
    ? `K${r.amount} per paying subscriber`
    : r.kind === "percent"
      ? `${r.percent}% of revenue from their codes`
      : "No payout";

/* ── Sums ── */
export type PartnerBalance = {
  payers: number; // people who paid with one of their codes (refunds left out)
  revenue: PerCurrency; // what those payments brought in
  earned: PerCurrency; // what the rule says we owe in total
  paid: PerCurrency; // payouts recorded as expenses
  owed: PerCurrency; // earned minus paid; negative means we paid ahead
};

export const partnerPayments = (p: Pick<Partner, "promoCodes">, payments: Payment[]) =>
  payments.filter((x) => isRevenue(x) && !!x.promoCode && p.promoCodes.includes(x.promoCode));
export const partnerPayouts = (p: Pick<Partner, "id">, expenses: Expense[]) =>
  expenses.filter((e) => e.partnerId === p.id && e.category === "partner-payout");

export function partnerBalance(
  p: Pick<Partner, "id" | "promoCodes" | "rule">,
  payments: Payment[],
  expenses: Expense[],
): PartnerBalance {
  const mine = partnerPayments(p, payments);
  const payers = new Set(mine.map((x) => x.userId)).size;
  const revenue = zero();
  mine.forEach((x) => (revenue[x.currency] = round2(revenue[x.currency] + x.amount)));
  const earned = zero();
  if (p.rule.kind === "per-signup") earned.ZMW = round2(payers * p.rule.amount);
  if (p.rule.kind === "percent") {
    const pct = p.rule.percent;
    (Object.keys(revenue) as Currency[]).forEach(
      (c) => (earned[c] = round2((revenue[c] * pct) / 100)),
    );
  }
  const paid = zero();
  partnerPayouts(p, expenses).forEach(
    (e) => (paid[e.currency] = round2(paid[e.currency] + e.amount)),
  );
  return { payers, revenue, earned, paid, owed: minus(earned, paid) };
}

export const partnerForCode = (partners: Partner[], code: string | null | undefined) =>
  (code && partners.find((p) => p.promoCodes.includes(code))) || null;

/** Revenue by partner, through the promo codes linked to them. "none" is everything else. */
export function revenueByPartner(payments: Payment[], partners: Partner[]): Breakdown<string>[] {
  const rows = new Map<string, Breakdown<string>>();
  for (const x of payments.filter(isRevenue)) {
    const p = partnerForCode(partners, x.promoCode);
    const key = p?.id ?? "none";
    const r = rows.get(key) ?? { key, label: p?.name ?? "No partner", count: 0, net: zero() };
    r.count++;
    r.net[x.currency] = round2(r.net[x.currency] + x.amount);
    rows.set(key, r);
  }
  return [...rows.values()].sort((a, b) =>
    a.key === "none" ? 1 : b.key === "none" ? -1 : b.count - a.count,
  );
}

/* ── Sample rows (seeded from the promo codes' partner names) ── */
const seedInfo: Record<string, Omit<Partner, "id" | "name" | "promoCodes" | "createdAt">> = {
  "partner-unza-su": {
    contactName: "Natasha (SU welfare secretary)",
    phone: "+260 977 100 245",
    email: "welfare@unzasu.example",
    rule: { kind: "percent", percent: 10 },
    notes: "Posters on campus and the SU WhatsApp channel.",
  },
  "partner-mwila": {
    contactName: "Mwila Chanda",
    phone: "+260 966 552 013",
    email: "mwila@mail.com",
    rule: { kind: "per-signup", amount: 30 },
    notes: "TikTok creator, Kitwe. Paid by Airtel Money.",
  },
};
export const seedPartners: Partner[] = [
  ...new Set(promos.map((p) => p.partnerId).filter((id): id is string => !!id)),
].map((id) => {
  const codes = promos.filter((p) => p.partnerId === id);
  return {
    id,
    name: codes[0]!.partner ?? id,
    promoCodes: codes.map((p) => p.code),
    createdAt: "2026-10-01T08:00:00Z",
    ...(seedInfo[id] ?? {
      contactName: "",
      phone: "",
      email: "",
      rule: { kind: "none" },
      notes: "",
    }),
  };
});

/* ── Store ── */
const KEY = "instayhomes-admin-partners-demo";
export const usePartners = () => useJson<Partner[]>(KEY, seedPartners);
export const readPartners = () => readJson<Partner[]>(KEY, seedPartners);
const save = (rows: Partner[]) => writeJson(KEY, rows);
export const resetPartners = () => writeJson(KEY, null);

export function validatePartner(input: PartnerInput): string | null {
  if (!input.name.trim()) return "Give the partner a name.";
  if (input.rule.kind === "per-signup" && !(input.rule.amount > 0))
    return "Enter the Kwacha amount per paying subscriber.";
  if (input.rule.kind === "percent" && !(input.rule.percent > 0 && input.rule.percent <= 100))
    return "Enter a percent from 1 to 100.";
  return null;
}

const clean = (i: PartnerInput): PartnerInput => ({
  ...i,
  name: i.name.trim(),
  contactName: i.contactName.trim(),
  phone: i.phone.trim(),
  email: i.email.trim(),
  notes: i.notes.trim(),
  promoCodes: [...new Set(i.promoCodes)],
});
/** A code moves to this partner: take it off anyone else. */
const claimCodes = (rows: Partner[], id: string, codes: string[]) =>
  rows.map((p) =>
    p.id === id ? p : { ...p, promoCodes: p.promoCodes.filter((c) => !codes.includes(c)) },
  );

let counter = 0;
export function addPartner(input: PartnerInput): Partner {
  const p: Partner = {
    ...clean(input),
    id: `partner-${Date.now()}-${++counter}`,
    createdAt: new Date().toISOString(),
  };
  save(claimCodes([...readPartners(), p], p.id, p.promoCodes));
  logChange({
    area: "partners",
    entityId: p.id,
    entityLabel: p.name,
    action: "create",
    summary: `Added partner ${p.name} (${ruleLabel(p.rule)}${p.promoCodes.length ? `, codes ${p.promoCodes.join(", ")}` : ""})`,
  });
  return p;
}

export function updatePartner(id: string, input: PartnerInput) {
  const rows = readPartners();
  const old = rows.find((p) => p.id === id);
  if (!old) return;
  const next: Partner = { ...old, ...clean(input) };
  save(
    claimCodes(
      rows.map((p) => (p.id === id ? next : p)),
      id,
      next.promoCodes,
    ),
  );
  const changes: string[] = [];
  if (old.name !== next.name) changes.push(`name to ${next.name}`);
  if (old.contactName !== next.contactName || old.phone !== next.phone || old.email !== next.email)
    changes.push("contact details");
  const added = next.promoCodes.filter((c) => !old.promoCodes.includes(c));
  const removed = old.promoCodes.filter((c) => !next.promoCodes.includes(c));
  if (added.length) changes.push(`linked ${added.join(", ")}`);
  if (removed.length) changes.push(`unlinked ${removed.join(", ")}`);
  if (ruleLabel(old.rule) !== ruleLabel(next.rule))
    changes.push(`payout rule from "${ruleLabel(old.rule)}" to "${ruleLabel(next.rule)}"`);
  if (old.notes !== next.notes) changes.push("notes");
  logChange({
    area: "partners",
    entityId: id,
    entityLabel: next.name,
    action: "update",
    summary: `Edited ${next.name}${changes.length ? `: ${changes.join("; ")}` : ""}`,
  });
}

export type PayoutInput = {
  date: string;
  amount: number;
  currency: Currency;
  note: string;
  receipt: string | null;
};
/** Saves a "partner payout" expense linked to the partner, which lowers what we owe. Null if it could not be saved. */
export function recordPayout(partnerId: string, input: PayoutInput): Expense | null {
  const p = readPartners().find((x) => x.id === partnerId);
  if (!p) return null;
  const e = addExpense(
    {
      date: input.date,
      category: "partner-payout",
      amount: input.amount,
      currency: input.currency,
      note: input.note.trim() || `Payout to ${p.name}`,
      receipt: input.receipt,
      source: null,
      campaign: null,
      partnerId,
    },
    { log: false },
  );
  if (!e) return null;
  const summary = `Recorded a payout of ${money(e.amount, e.currency)} to ${p.name} on ${e.date}`;
  logChange({
    area: "finance",
    entityId: e.id,
    entityLabel: `Payout to ${p.name}`,
    action: "create",
    summary,
  });
  logChange({
    area: "partners",
    entityId: p.id,
    entityLabel: p.name,
    action: "record-payout",
    summary,
  });
  return e;
}

export const owedLabel = (b: PartnerBalance) => moneyBoth(b.owed);
