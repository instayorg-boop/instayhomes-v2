// Admin data for Partners: influencers, student unions and campus reps who share promo codes.
// Partners and promo codes (definitions only) live in the database (src/lib/db/partners.ts), and
// this file keeps a client cache of both so the pages keep their synchronous API. What we owe
// partners is still worked out from the demo payments and the payouts recorded as expenses
// (admin-users.ts, admin-finance.ts); a code's `uses` also come from the demo data. Without
// Supabase env vars (tests, plain previews) it runs on the sample rows, in memory only.
import { logChange } from "@/lib/admin-audit";
import { createCache } from "@/lib/admin-cache";
import { promos as sampleCodes, type Promo } from "@/lib/admin-sample";
import {
  createPromoFn,
  fetchPartnerData,
  savePartnerFn,
  setPromoActiveFn,
  type PartnerData,
  type PromoRecord,
} from "@/lib/db/partners";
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
  ...new Set(sampleCodes.map((p) => p.partnerId).filter((id): id is string => !!id)),
].map((id) => {
  const codes = sampleCodes.filter((p) => p.partnerId === id);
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

/* ── Client cache: partners and promo codes together ── */
type PartnerDb = { partners: Partner[]; promos: Promo[] };

const sampleUses = (code: string) => sampleCodes.find((c) => c.code === code)?.uses ?? [];
/** Adds what the database does not hold: the partner's name and the demo uses. */
const toPromo = (r: PromoRecord, partners: Partner[]): Promo => ({
  ...r,
  partner: partners.find((p) => p.id === r.partnerId)?.name ?? null,
  uses: sampleUses(r.code),
});
const fromServer = (d: PartnerData): PartnerDb => ({
  partners: d.partners,
  promos: d.promos.map((r) => toPromo(r, d.partners)),
});
/** The codes of each partner are the source of truth: point every promo at its partner. */
const relink = ({ partners, promos }: PartnerDb): PartnerDb => ({
  partners,
  promos: promos.map((c) => {
    const owner = partners.find((p) => p.promoCodes.includes(c.code)) ?? null;
    return { ...c, partnerId: owner?.id ?? null, partner: owner?.name ?? null };
  }),
});

const cache = createCache<PartnerDb>({
  seed: { partners: seedPartners, promos: sampleCodes },
  empty: { partners: [], promos: [] },
  load: async () => fromServer(await fetchPartnerData()),
  what: "partners and promo codes",
});
const applyServer = (d: PartnerData) => cache.publish(fromServer(d));

export const usePartners = () => cache.use((s) => s.partners);
export const readPartners = () => cache.read().partners;
export const usePromos = () => cache.use((s) => s.promos);
export const readPromos = () => cache.read().promos;
export const resetPartners = () => cache.reset();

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
  const now = cache.read();
  cache.publish(relink({ ...now, partners: claimCodes([...now.partners, p], p.id, p.promoCodes) }));
  cache.persist(() => savePartnerFn({ data: { partner: p, create: true } }), applyServer);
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
  const now = cache.read();
  const old = now.partners.find((p) => p.id === id);
  if (!old) return;
  const next: Partner = { ...old, ...clean(input) };
  cache.publish(
    relink({
      ...now,
      partners: claimCodes(
        now.partners.map((p) => (p.id === id ? next : p)),
        id,
        next.promoCodes,
      ),
    }),
  );
  cache.persist(() => savePartnerFn({ data: { partner: next, create: false } }), applyServer);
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

/* ── Promo codes (definitions in the database; `uses` stay demo data) ── */
const promoDetail = (p: Pick<Promo, "code" | "value" | "type" | "limit" | "ends">) =>
  `${p.type === "percent" ? `${p.value}% off` : `K${p.value} off`}${p.limit ? `, max ${p.limit} uses` : ""}, until ${p.ends}`;

/** Creates a code. A code belongs to one partner at most, so a linked partner gains it. */
export function addPromo(p: Promo) {
  const now = cache.read();
  const next: Promo = { ...p, uses: [] };
  const partners = p.partnerId
    ? now.partners.map((x) =>
        x.id === p.partnerId ? { ...x, promoCodes: [...new Set([...x.promoCodes, p.code])] } : x,
      )
    : now.partners;
  cache.publish(relink({ partners, promos: [next, ...now.promos] }));
  const { uses: _uses, partner: _partner, ...record } = next;
  cache.persist(() => createPromoFn({ data: { promo: record } }), applyServer);
  logChange({
    area: "promos",
    entityId: p.code,
    entityLabel: p.code,
    action: "create",
    summary: `Created promo code ${p.code} (${promoDetail(p)}${next.partner ? `, partner ${next.partner}` : ""})`,
  });
}

/** Pauses or resumes a code. */
export function setPromoActive(code: string, active: boolean) {
  const now = cache.read();
  const p = now.promos.find((x) => x.code === code);
  if (!p || p.active === active) return;
  cache.publish({
    ...now,
    promos: now.promos.map((x) => (x.code === code ? { ...x, active } : x)),
  });
  cache.persist(() => setPromoActiveFn({ data: { code, active } }), applyServer);
  logChange({
    area: "promos",
    entityId: code,
    entityLabel: code,
    action: active ? "resume" : "pause",
    summary: active ? `Turned ${code} back on` : `Paused ${code}`,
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
