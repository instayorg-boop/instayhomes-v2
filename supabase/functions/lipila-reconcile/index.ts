import { db, json } from "../_shared/core.ts";
import { settleLipila } from "../_shared/lipila.ts";

const constantTimeEqual = (left: string, right: string) => {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index++) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
};

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const expectedSecret = Deno.env.get("LIPILA_RECONCILE_CRON_SECRET");
  if (!expectedSecret) {
    console.error("LIPILA_RECONCILE_CRON_SECRET is not set");
    return json({ error: "Reconciliation is not configured." }, 500);
  }
  const providedSecret = req.headers.get("x-cron-secret") ?? "";
  if (!constantTimeEqual(providedSecret, expectedSecret)) {
    console.warn("Lipila reconciliation rejected", { reason: "unauthorized" });
    return json({ error: "Unauthorized." }, 401);
  }

  const sb = db();
  const cutoff = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
  console.info("Lipila reconciliation started", { cutoff });
  const { data: payments, error } = await sb
    .from("payments")
    .select("reference")
    .eq("status", "pending")
    .like("reference", "LP-%")
    .gte("created_at", cutoff)
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    console.error("Could not load pending Lipila payments", error);
    return json({ error: "Could not load pending Lipila payments." }, 500);
  }
  if (!payments) {
    console.error("Supabase returned no pending Lipila payment data");
    return json({ error: "Could not load pending Lipila payments." }, 500);
  }
  console.info("Lipila reconciliation payments loaded", { count: payments.length });

  let succeeded = 0;
  let failed = 0;
  let pending = 0;
  let errors = 0;

  for (const payment of payments) {
    try {
      const current = await settleLipila(payment.reference);
      if (current?.status === "succeeded") succeeded++;
      else if (current?.status === "failed") failed++;
      else pending++;
    } catch (error) {
      errors++;
      console.error("Could not reconcile Lipila payment", {
        reference: payment.reference,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  console.info("Lipila reconciliation completed", {
    checked: payments.length,
    succeeded,
    failed,
    pending,
    errors,
  });
  return json(
    { checked: payments.length, succeeded, failed, pending, errors },
    errors > 0 ? 500 : 200,
  );
});
