// Plan prices the admin can change. Read by everyone (RLS: public select) so the site shows them;
// written only here, by an admin with the finance permission. The payments function charges from
// the same table, so what the page shows is what is charged.
import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase, dbConfigured } from "@/lib/db/client";

export type PlanPrices = Record<string, number>;

export async function fetchPlanPrices(): Promise<PlanPrices> {
  if (!dbConfigured) return {};
  const { data, error } = await supabase.from("plan_prices").select("plan, amount");
  if (error) throw error;
  return Object.fromEntries(data.map((r) => [r.plan, Number(r.amount)]));
}

export const planPricesKey = ["plan-prices"] as const;
export const planPricesQuery = queryOptions({
  queryKey: planPricesKey,
  queryFn: fetchPlanPrices,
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
