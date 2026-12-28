// POST {plan, phone, email} -> starts a mobile money payment. GET ?reference= -> its status.
// Auth: the caller's Supabase access token (checked here). Amounts come from the server, never the client.
import { cors, db, json, lenco, parsePhone, planAmount, PLANS, settle, type PlanId } from "../_shared/core.ts";

type Quote = { amount: number } | { error: string };

/** The price after a promo code, decided here and nowhere else. Rounds like the website does. */
async function quote(sb: ReturnType<typeof db>, rawCode: string, planId: PlanId): Promise<Quote> {
  const base = await planAmount(sb, planId);
  const code = rawCode.trim().toUpperCase();
  const { data: p } = await sb.from("promo_codes").select("*").eq("code", code).eq("active", true).maybeSingle();
  if (!p) return { error: "That code isn't valid." };
  const today = new Date().toISOString().slice(0, 10);
  if (today < p.starts || today > p.ends) return { error: "That code has expired." };
  if (p.plans.length && !p.plans.includes(planId)) return { error: "That code doesn't work on this plan." };
  if (p.usage_limit != null) {
    const recent = new Date(Date.now() - 15 * 60_000).toISOString();
    const { count } = await sb.from("payments").select("id", { count: "exact", head: true })
      .eq("promo_code", code).or(`status.eq.succeeded,and(status.eq.pending,created_at.gte.${recent})`);
    if ((count ?? 0) >= p.usage_limit) return { error: "That code has been used up." };
  }
  const amount = Math.round(p.type === "percent" ? base * (1 - Number(p.value) / 100) : base - Number(p.value));
  if (amount < 1) return { error: "That code can't cover the full price." };
  return { amount };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const sb = db();
  // Public: what would this code cost on each plan? (Shown before sign-in; charging re-checks it.)
  const promoParam = req.method === "GET" ? new URL(req.url).searchParams.get("promo") : null;
  if (promoParam) {
    const amounts: Record<string, number> = {};
    let error = "That code isn't valid.";
    for (const id of Object.keys(PLANS) as PlanId[]) {
      const q = await quote(sb, promoParam, id);
      if ("amount" in q) amounts[id] = q.amount;
      else error = q.error;
    }
    return Object.keys(amounts).length ? json({ valid: true, amounts }) : json({ valid: false, error });
  }
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth } = token ? await sb.auth.getUser(token) : { data: { user: null } };
  const user = auth.user;
  if (!user) return json({ error: "Sign in to pay." }, 401);

  try {
    if (req.method === "GET") {
      const ref = new URL(req.url).searchParams.get("reference") ?? "";
      const { data: pay } = await sb.from("payments").select("*").eq("reference", ref).eq("user_id", user.id).maybeSingle();
      if (!pay) return json({ error: "Payment not found." }, 404);
      // The webhook is the fast path; if it is late, ask Lenco directly after a few seconds.
      const fresh = pay.status === "pending" && Date.now() - Date.parse(pay.created_at) > 5000 ? await settle(ref) : pay;
      return json(view(fresh ?? pay));
    }
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

    const body = await req.json().catch(() => ({}));
    const plan = PLANS[body.plan as PlanId];
    if (!plan) return json({ error: "That plan can't be paid for here." }, 400);
    const phone = parsePhone(String(body.phone ?? ""), body.network);
    if (!phone) return json({ error: "Enter a valid MTN, Airtel or Zamtel number." }, 400);
    const email = String(body.email || user.email || "").trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Enter a valid email for your receipt." }, 400);

    // Double tap / retry: reuse a payment started in the last 3 minutes for the same plan and number.
    let amount: number = await planAmount(sb, body.plan as PlanId);
    const promo = body.promo ? String(body.promo).trim().toUpperCase() : null;
    if (promo) {
      const q = await quote(sb, promo, body.plan);
      if ("error" in q) return json({ error: q.error }, 400);
      amount = q.amount;
    }
    const since = new Date(Date.now() - 3 * 60_000).toISOString();
    const { data: open } = await sb.from("payments").select("*").eq("user_id", user.id).eq("status", "pending")
      .eq("plan", body.plan).eq("amount", amount).eq("phone", phone.local).gte("created_at", since).limit(1).maybeSingle();
    if (open) return json(view(open));

    const reference = "IH-" + crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase();
    const { error: insErr } = await sb.from("payments").insert({
      user_id: user.id, plan: body.plan, amount, currency: plan.currency, promo_code: promo,
      operator: phone.operator, phone: phone.local, email, reference,
    });
    if (insErr) throw insErr;

    const res = await lenco("/collections/mobile-money", {
      method: "POST",
      body: JSON.stringify({ amount, reference, phone: phone.local, operator: phone.operator, country: "zm" }),
    });
    const c = res.body?.data;
    if (!res.ok || !c || c.status === "failed") {
      const reason = c?.reasonForFailure || res.body?.message || "We couldn't send the payment request.";
      await sb.rpc("fail_payment", { p_reference: reference, p_reason: reason });
    } else if (c.status === "successful") {
      await settle(reference);
    }
    const { data: pay } = await sb.from("payments").select("*").eq("reference", reference).single();
    return json(view(pay));
  } catch (e) {
    console.error(e);
    const error = req.method === "POST"
      ? "We couldn't confirm whether the payment request started. Check your phone before trying again."
      : "We couldn't check the payment status just now. Try again shortly.";
    return json({ error }, 500);
  }
});

const view = (p: Record<string, unknown>) => ({
  reference: p.reference, status: p.status, plan: p.plan, amount: p.amount, currency: p.currency,
  phone: p.phone, email: p.email, reason: p.failure_reason,
});
