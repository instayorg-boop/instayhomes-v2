// Partners and promo codes in the database. They live together because a code belongs to one
// partner at most (`promo_codes.partner_id`); a Partner's `promoCodes` is built from that column.
// Admin reads/writes are createServerFn handlers on the service-role client. Only definitions are
// stored: what a code was used for (payments, balances) still comes from the demo finance data.
// The UI-facing wrapper is src/lib/admin-partners.ts.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminClient } from "@/lib/db/service.server";
import { validatePartner, type Partner, type PayoutRule } from "@/lib/admin-partners";
import { validatePromo, type Promo } from "@/lib/admin-promos";
import { plans, type PlanId } from "@/lib/plus";

// TODO: drop these local row types and casts once src/lib/db/types.ts is regenerated with
// partners and promo_codes.
export type PartnerRow = {
  id: string;
  name: string;
  contact_name: string;
  phone: string;
  email: string;
  rule: PayoutRule;
  notes: string;
  created_at: string;
};
export type PromoRow = {
  code: string;
  type: "percent" | "fixed";
  value: number | string;
  plans: string[];
  usage_limit: number | null;
  starts: string;
  ends: string;
  partner_id: string | null;
  active: boolean;
};

/** A promo code's definition. Its uses and the partner's name are added on the client. */
export type PromoRecord = Omit<Promo, "uses" | "partner">;
export type PartnerData = { partners: Partner[]; promos: PromoRecord[] };

/* ── Row <-> value mapping (pure) ── */
export const promoFromRow = (r: PromoRow): PromoRecord => ({
  code: r.code,
  type: r.type,
  value: Number(r.value),
  plans: r.plans as PlanId[],
  limit: r.usage_limit,
  starts: r.starts,
  ends: r.ends,
  partnerId: r.partner_id,
  active: r.active,
});

export const promoToRow = (p: PromoRecord): PromoRow => ({
  code: p.code,
  type: p.type,
  value: p.value,
  plans: p.plans,
  usage_limit: p.limit,
  starts: p.starts,
  ends: p.ends,
  partner_id: p.partnerId,
  active: p.active,
});

export function partnersFromRows(partners: PartnerRow[], promos: PromoRow[]): Partner[] {
  return partners.map((r) => ({
    id: r.id,
    name: r.name,
    contactName: r.contact_name,
    phone: r.phone,
    email: r.email,
    promoCodes: promos.filter((c) => c.partner_id === r.id).map((c) => c.code),
    rule: r.rule,
    notes: r.notes,
    createdAt: r.created_at,
  }));
}

/** Reading definitions: also screens that show promo/partner names next to users, money and traffic. */
const PARTNER_READ = [
  "promos",
  "traffic",
  "users.view",
  "finance.revenue",
  "finance.expenses",
] as const;
const db = async (read = false) =>
  (await adminClient(read ? PARTNER_READ : "promos")) as unknown as SupabaseClient;
const fail = (r: { error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
};
const PROMO_COLUMNS = "code, type, value, plans, usage_limit, starts, ends, partner_id, active";
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const CODE = /^[A-Z0-9]{3,20}$/;

/* ── Input validation ── */
const ruleSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("per-signup"), amount: z.number().finite().min(0).max(1_000_000) }),
  z.object({ kind: z.literal("percent"), percent: z.number().finite().min(0).max(100) }),
  z.object({ kind: z.literal("none") }),
]);
export const PARTNER_LIMITS = {
  promoCodes: 100,
  name: 120,
  contact: 120,
  phone: 40,
  email: 254,
  notes: 2000,
};
export const savePartnerSchema = z.object({
  partner: z.object({
    id: z.string().max(64),
    name: z.string().max(PARTNER_LIMITS.name),
    contactName: z.string().max(PARTNER_LIMITS.contact),
    phone: z.string().max(PARTNER_LIMITS.phone),
    email: z.string().max(PARTNER_LIMITS.email),
    promoCodes: z.array(z.string().max(20)).max(PARTNER_LIMITS.promoCodes),
    rule: ruleSchema,
    notes: z.string().max(PARTNER_LIMITS.notes),
    createdAt: z.string().max(40),
  }),
  create: z.boolean(),
});
export const createPromoSchema = z.object({
  promo: z.object({
    code: z.string().max(20),
    type: z.enum(["percent", "fixed"]),
    value: z.number().finite().min(0).max(10_000_000),
    plans: z.array(z.enum(plans.map((p) => p.id) as [PlanId, ...PlanId[]])).max(20),
    limit: z.number().finite().min(0).max(10_000_000).nullable(),
    starts: z.string().max(10),
    ends: z.string().max(10),
    partnerId: z.string().max(64).nullable(),
    active: z.boolean(),
  }),
});
export const setPromoActiveSchema = z.object({ code: z.string().max(20), active: z.boolean() });

async function loadAll(client: SupabaseClient): Promise<PartnerData> {
  const [p, c] = await Promise.all([
    client.from("partners").select("*").order("created_at").order("id"),
    client.from("promo_codes").select(PROMO_COLUMNS).order("created_at").order("code"),
  ]);
  fail(p);
  fail(c);
  const promoRows = c.data as PromoRow[];
  return {
    partners: partnersFromRows(p.data as PartnerRow[], promoRows),
    promos: promoRows.map(promoFromRow),
  };
}

export const fetchPartnerData = createServerFn({ method: "GET" }).handler(
  async (): Promise<PartnerData> => loadAll(await db(true)),
);

/**
 * Creates or edits a partner and sets which codes are theirs: a code listed here is taken from
 * its previous partner, a code no longer listed is freed. Returns everything, since codes moved.
 */
export const savePartnerFn = createServerFn({ method: "POST" })
  .inputValidator(savePartnerSchema)
  .handler(async ({ data }): Promise<PartnerData> => {
    const p = data.partner;
    if (!ID.test(p.id)) throw new Error("Invalid partner id.");
    const problem = validatePartner(p);
    if (problem) throw new Error(problem);
    const codes = [...new Set(p.promoCodes)];
    if (codes.some((c) => !CODE.test(c))) throw new Error("Invalid promo code.");
    const client = await db();

    if (codes.length) {
      const known = await client.from("promo_codes").select("code").in("code", codes);
      fail(known);
      const have = new Set((known.data as { code: string }[]).map((r) => r.code));
      const missing = codes.filter((c) => !have.has(c));
      if (missing.length) throw new Error(`Unknown promo code: ${missing.join(", ")}.`);
    }

    const fields = {
      name: p.name.trim(),
      contact_name: p.contactName.trim(),
      phone: p.phone.trim(),
      email: p.email.trim(),
      rule: p.rule,
      notes: p.notes.trim(),
    };
    fail(
      data.create
        ? await client.from("partners").insert({ id: p.id, ...fields })
        : await client.from("partners").update(fields).eq("id", p.id),
    );

    // Free codes that are no longer theirs, then claim the listed ones (taking them from anyone else).
    const free = client.from("promo_codes").update({ partner_id: null }).eq("partner_id", p.id);
    fail(codes.length ? await free.not("code", "in", `(${codes.join(",")})`) : await free);
    if (codes.length)
      fail(await client.from("promo_codes").update({ partner_id: p.id }).in("code", codes));
    return loadAll(client);
  });

/** A new promo code. The code must be free (checked here as well as by the primary key). */
export const createPromoFn = createServerFn({ method: "POST" })
  .inputValidator(createPromoSchema)
  .handler(async ({ data }): Promise<PartnerData> => {
    const p = data.promo;
    const client = await db();
    const existing = await client.from("promo_codes").select("code");
    fail(existing);
    if (p.plans.some((x) => !plans.some((pl) => pl.id === x))) throw new Error("Unknown plan.");
    const problem = validatePromo(existing.data as { code: string }[], p);
    if (problem) throw new Error(problem);
    if (p.partnerId) {
      const partner = await client.from("partners").select("id").eq("id", p.partnerId);
      fail(partner);
      if (!(partner.data as unknown[]).length) throw new Error("That partner no longer exists.");
    }
    const r = await client.from("promo_codes").insert(promoToRow(p));
    if (r.error)
      throw new Error(r.error.code === "23505" ? `${p.code} is already taken.` : r.error.message);
    return loadAll(client);
  });

export const setPromoActiveFn = createServerFn({ method: "POST" })
  .inputValidator(setPromoActiveSchema)
  .handler(async ({ data }): Promise<PartnerData> => {
    if (!CODE.test(data.code)) throw new Error("Invalid promo code.");
    const client = await db();
    fail(await client.from("promo_codes").update({ active: !!data.active }).eq("code", data.code));
    return loadAll(client);
  });
