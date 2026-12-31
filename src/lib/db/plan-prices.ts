// Plan prices the admin can change. Read by everyone (RLS: public select) so the site shows them;
// written only here, by an admin with the finance permission. The payments function charges from
// the same table, so what the page shows is what is charged.
import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase, dbConfigured } from "@/lib/db/client";

export type PlanPrices = Record<string, number>;

/** One plan's row: what it costs now, and its regular price while an early price runs. */
export type PlanPriceRow = { amount: number; regular: number | null; earlyEndsAt: number | null };
export type PlanPriceTable = Record<string, PlanPriceRow>;
/** An early price that is still running: the regular price shown beside it, and when it ends. */
export type EarlyPrice = { regular: number; endsAt: number };

/**
 * What each plan costs at `now`. Once an early price has ended this is the regular price, even
 * before the database job has moved it, so a page left open across the end shows the new price.
 */
export function currentPlanPrices(table: PlanPriceTable, now = Date.now()): PlanPrices {
  return Object.fromEntries(
    Object.entries(table).map(([plan, row]) => [
      plan,
      row.regular !== null && row.earlyEndsAt !== null && now >= row.earlyEndsAt
        ? row.regular
        : row.amount,
    ]),
  );
}

/** The early prices still running at `now`, by plan. */
export function earlyPlanPrices(
  table: PlanPriceTable,
  now = Date.now(),
): Record<string, EarlyPrice> {
  const early: Record<string, EarlyPrice> = {};
  for (const [plan, row] of Object.entries(table)) {
    if (row.regular === null || row.earlyEndsAt === null) continue;
    if (now >= row.earlyEndsAt || row.regular <= row.amount) continue;
    early[plan] = { regular: row.regular, endsAt: row.earlyEndsAt };
  }
  return early;
}

export async function fetchPlanPriceTable(): Promise<PlanPriceTable> {
  if (!dbConfigured) return {};
  const { data, error } = await supabase
    .from("plan_prices")
    .select("plan, amount, regular_amount, early_ends_at");
  if (error) throw error;
  return Object.fromEntries(
    data.map((r) => {
      const regular = r.regular_amount === null ? null : Number(r.regular_amount);
      const endsAt = r.early_ends_at === null ? null : Date.parse(r.early_ends_at);
      return [
        r.plan,
        {
          amount: Number(r.amount),
          regular: regular !== null && Number.isFinite(regular) ? regular : null,
          earlyEndsAt: endsAt !== null && Number.isFinite(endsAt) ? endsAt : null,
        },
      ];
    }),
  );
}

/** What each plan costs right now. */
export async function fetchPlanPrices(): Promise<PlanPrices> {
  return currentPlanPrices(await fetchPlanPriceTable());
}

export const planPricesKey = ["plan-prices"] as const;
export const planPricesQuery = queryOptions({
  queryKey: planPricesKey,
  queryFn: fetchPlanPriceTable,
  staleTime: 60_000,
});

const price = z.number().int().min(1).max(100_000);
export const savePlanPricesFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ "self-service": price, assisted: price }))
  .handler(async ({ data }) => {
    const { adminClient } = await import("@/lib/db/service.server");
    const { insertAudit } = await import("@/lib/db/audit");
    // Changing what people are charged is an owner-level (profit) permission.
    const sb = await adminClient("finance.expenses");
    const { data: before } = await sb.from("plan_prices").select("plan, amount");
    const old = Object.fromEntries((before ?? []).map((r) => [r.plan, Number(r.amount)]));
    const changes: string[] = [];
    for (const plan of ["self-service", "assisted"] as const) {
      if (old[plan] === data[plan]) continue;
      const { error } = await sb
        .from("plan_prices")
        .upsert({ plan, amount: data[plan], updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
      changes.push(`${plan} K${old[plan] ?? "?"} to K${data[plan]}`);
    }
    if (changes.length)
      await insertAudit(sb, {
        area: "finance",
        entityId: "plan-prices",
        entityLabel: "Plan prices",
        action: "price-change",
        summary: `Changed plan prices: ${changes.join(", ")}`,
      });
    return { ok: true as const };
  });
