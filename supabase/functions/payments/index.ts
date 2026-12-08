// POST {plan, phone, email} -> starts a mobile money payment. GET ?reference= -> its status.
// Auth: the caller's Supabase access token (checked here). Amounts come from the server, never the client.
import { cors, db, json, lenco, parsePhone, PLANS, settle, type PlanId } from "../_shared/core.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const sb = db();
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
    const phone = parsePhone(String(body.phone ?? ""));
    if (!phone) return json({ error: "Enter a valid MTN, Airtel or Zamtel number." }, 400);
    const email = String(body.email || user.email || "").trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Enter a valid email for your receipt." }, 400);

    // Double tap / retry: reuse a payment started in the last 3 minutes for the same plan and number.
    const since = new Date(Date.now() - 3 * 60_000).toISOString();
    const { data: open } = await sb.from("payments").select("*").eq("user_id", user.id).eq("status", "pending")
      .eq("plan", body.plan).eq("phone", phone.local).gte("created_at", since).limit(1).maybeSingle();
    if (open) return json(view(open));

    const reference = "IH-" + crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase();
    const { error: insErr } = await sb.from("payments").insert({
      user_id: user.id, plan: body.plan, amount: plan.amount, currency: plan.currency,
      operator: phone.operator, phone: phone.local, email, reference,
    });
    if (insErr) throw insErr;

    const res = await lenco("/collections/mobile-money", {
      method: "POST",
      body: JSON.stringify({ amount: plan.amount, reference, phone: phone.local, operator: phone.operator, country: "zm" }),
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
    return json({ error: "Something went wrong. Nothing was charged. Please try again." }, 500);
  }
});

const view = (p: any) => ({
  reference: p.reference, status: p.status, plan: p.plan, amount: p.amount, currency: p.currency,
  phone: p.phone, email: p.email, reason: p.failure_reason,
});
