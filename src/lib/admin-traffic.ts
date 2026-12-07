// DEMO admin data for Traffic sources. A source is the `source` a user picked or arrived with
// (src/lib/admin-users.ts) and the campaign is their `sourceDetail`. Spend is expenses linked
// to the source, and those stay demo data. Campaigns with tracking links (the campaigns table) live
// in the database (src/lib/db/campaigns.ts); this file keeps a client cache of them so the pages
// keep their synchronous API. Without Supabase env vars (tests, plain previews) the cache starts
// from the sample campaigns and stays in memory.
import { createCache } from "@/lib/admin-cache";
import { logChange } from "@/lib/admin-audit";
import { getCurrentAdmin } from "@/lib/admin-team";
import { createCampaignFn, deleteCampaignFn, fetchCampaigns } from "@/lib/db/campaigns";
import { sourceLabel, type AdminDb, type AdminUser, type Source } from "@/lib/admin-users";
import {
  ALL_TIME,
  expenseTotals,
  inRange,
  isRevenue,
  money,
  round2,
  zero,
  type Expense,
  type PerCurrency,
  type Range,
} from "@/lib/admin-finance";

export const sources = Object.keys(sourceLabel) as Source[];
export const isSource = (s: string): s is Source => (sources as string[]).includes(s);

export type CostPer = { ZMW: number | null; USD: number | null };
export type TrafficRow = {
  key: string; // source id, or campaign name ("" for none)
  label: string;
  signups: number; // signed up in the range
  payers: number; // of those, how many have paid (refunded payments left out)
  conversion: number | null; // payers ÷ signups, 0 to 1
  revenue: PerCurrency; // money received in the range from people who came this way
  spend: PerCurrency; // expenses in the range linked to it
  costPerSubscriber: CostPer; // spend ÷ payers, per currency; null with no payers
};

function row(
  key: string,
  label: string,
  users: AdminUser[],
  db: Pick<AdminDb, "payments">,
  spendRows: Expense[],
  range: Range,
): TrafficRow {
  const ids = new Set(users.map((u) => u.id));
  const cohort = users.filter((u) => inRange(u.signedUpAt, range));
  const paidEver = new Set(
    db.payments.filter((p) => isRevenue(p) && ids.has(p.userId)).map((p) => p.userId),
  );
  const payers = cohort.filter((u) => paidEver.has(u.id)).length;
  const revenue = zero();
  db.payments
    .filter((p) => isRevenue(p) && ids.has(p.userId) && inRange(p.createdAt, range))
    .forEach((p) => (revenue[p.currency] = round2(revenue[p.currency] + p.amount)));
  const spend = expenseTotals(spendRows.filter((e) => inRange(e.date, range)));
  const per = (n: number) => (payers ? round2(n / payers) : null);
  return {
    key,
    label,
    signups: cohort.length,
    payers,
    conversion: cohort.length ? payers / cohort.length : null,
    revenue,
    spend,
    costPerSubscriber: {
      ZMW: spend.ZMW ? per(spend.ZMW) : payers ? 0 : null,
      USD: spend.USD ? per(spend.USD) : payers ? 0 : null,
    },
  };
}

export const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)}%`);
export const costLabel = (r: Pick<TrafficRow, "costPerSubscriber" | "spend">) => {
  const parts = (["ZMW", "USD"] as const).flatMap((k) => {
    const v = r.costPerSubscriber[k];
    return v ? [money(v, k)] : [];
  });
  if (parts.length) return parts.join(" · ");
  return r.spend.ZMW === 0 && r.spend.USD === 0 ? "No spend" : "No subscribers yet";
};

/** One row per source, most sign-ups first. */
export function sourceStats(
  db: Pick<AdminDb, "users" | "payments">,
  expenses: Expense[],
  range: Range = ALL_TIME,
): TrafficRow[] {
  return sources
    .map((s) =>
      row(
        s,
        sourceLabel[s],
        db.users.filter((u) => u.source === s),
        db,
        expenses.filter((e) => e.source === s),
        range,
      ),
    )
    .sort((a, b) => b.signups - a.signups || b.payers - a.payers);
}

/** Campaigns within one source: every `sourceDetail` seen, plus campaigns added here. "" = no campaign given. */
export function campaignStats(
  db: Pick<AdminDb, "users" | "payments">,
  expenses: Expense[],
  campaigns: Campaign[],
  source: Source,
  range: Range = ALL_TIME,
): TrafficRow[] {
  const users = db.users.filter((u) => u.source === source);
  const spendRows = expenses.filter((e) => e.source === source);
  const names = new Set<string>([
    ...users.map((u) => u.sourceDetail ?? ""),
    ...campaigns.filter((c) => c.source === source).map((c) => c.name),
    ...spendRows.map((e) => e.campaign ?? ""),
  ]);
  return [...names]
    .map((n) =>
      row(
        n,
        n || "No campaign given",
        users.filter((u) => (u.sourceDetail ?? "") === n),
        db,
        spendRows.filter((e) => (e.campaign ?? "") === n),
        range,
      ),
    )
    .sort((a, b) => (a.key === "" ? 1 : b.key === "" ? -1 : b.signups - a.signups));
}

/* ── Campaigns and tracking links ── */
export type Campaign = {
  id: string;
  source: Source;
  name: string;
  slug: string;
  createdAt: string;
  createdBy: string;
};
export const SITE = "https://instayhomes.com";
export const trackingLink = (slug: string) => `${SITE}/?src=${encodeURIComponent(slug)}`;
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

export const seedCampaigns: Campaign[] = [
  {
    id: "camp-1",
    source: "instagram",
    name: "Story ad, November",
    slug: "ig-nov",
    createdAt: "2026-11-03T09:00:00Z",
    createdBy: "Mwansa K.",
  },
  {
    id: "camp-2",
    source: "tiktok",
    name: "Mwila's video",
    slug: "tt-mwila",
    createdAt: "2026-11-01T09:00:00Z",
    createdBy: "Mwansa K.",
  },
  {
    id: "camp-3",
    source: "promo",
    name: "UNZA Students' Union poster",
    slug: "unza-poster",
    createdAt: "2026-10-02T09:00:00Z",
    createdBy: "Mwansa K.",
  },
];

const cache = createCache<Campaign[]>({
  seed: seedCampaigns,
  empty: [],
  load: () => fetchCampaigns(),
  what: "campaigns",
});
export const useCampaigns = () => cache.use((s) => s);
export const readCampaigns = () => cache.read();
export const resetCampaigns = () => cache.reset();

export function validateCampaign(
  rows: Campaign[],
  input: { source: Source; name: string; slug: string },
): string | null {
  if (!input.name.trim()) return "Give the campaign a name.";
  if (!/^[a-z0-9-]{2,40}$/.test(input.slug))
    return "The link code can use lowercase letters, numbers and dashes (2 to 40).";
  if (rows.some((c) => c.slug === input.slug))
    return "That link code is already used by another campaign.";
  if (
    rows.some(
      (c) => c.source === input.source && c.name.toLowerCase() === input.name.trim().toLowerCase(),
    )
  )
    return "This source already has a campaign with that name.";
  return null;
}

let counter = 0;
export function addCampaign(input: { source: Source; name: string; slug: string }): Campaign {
  const c: Campaign = {
    ...input,
    name: input.name.trim(),
    id: `camp-${Date.now()}-${++counter}`,
    createdAt: new Date().toISOString(),
    createdBy: getCurrentAdmin().name,
  };
  cache.publish([...readCampaigns(), c]);
  cache.persist(() => createCampaignFn({ data: { campaign: c } }), cache.publish);
  logChange({
    area: "traffic",
    entityId: c.source,
    entityLabel: sourceLabel[c.source],
    action: "create-campaign",
    summary: `Added campaign "${c.name}" with link ${trackingLink(c.slug)}`,
  });
  return c;
}

export function deleteCampaign(id: string, reason: string) {
  const rows = readCampaigns();
  const c = rows.find((x) => x.id === id);
  if (!c) return;
  cache.publish(rows.filter((x) => x.id !== id));
  cache.persist(() => deleteCampaignFn({ data: { id } }), cache.publish);
  logChange({
    area: "traffic",
    entityId: c.source,
    entityLabel: sourceLabel[c.source],
    action: "delete-campaign",
    summary: `Removed campaign "${c.name}" (${trackingLink(c.slug)})`,
    reason,
  });
}
