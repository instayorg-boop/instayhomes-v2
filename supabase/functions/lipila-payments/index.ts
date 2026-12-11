import {
  cors,
  db,
  json,
  parsePhone,
  planAmount,
  PLANS,
  sendReceipt,
  type PlanId,
} from "../_shared/core.ts";
import { isRecordValue, lipilaRequest, settleLipila } from "../_shared/lipila.ts";

type Quote = { amount: number } | { error: string };

async function quote(sb: ReturnType<typeof db>, rawCode: string, planId: PlanId): Promise<Quote> {
  const base = await planAmount(sb, planId);
  const code = rawCode.trim().toUpperCase();
  const { data: promo } = await sb
    .from("promo_codes")
    .select("*")
    .eq("code", code)
    .eq("active", true)
    .maybeSingle();
  if (!promo) return { error: "That code isn't valid." };
  const today = new Date().toISOString().slice(0, 10);
  if (today < promo.starts || today > promo.ends) return { error: "That code has expired." };
  if (promo.plans.length && !promo.plans.includes(planId)) {
    return { error: "That code doesn't work on this plan." };
  }
  if (promo.usage_limit != null) {
    const recent = new Date(Date.now() - 15 * 60_000).toISOString();
    const { count } = await sb
      .from("payments")
      .select("id", { count: "exact", head: true })
      .eq("promo_code", code)
      .or(`status.eq.succeeded,and(status.eq.pending,created_at.gte.${recent})`);
    if ((count ?? 0) >= promo.usage_limit) return { error: "That code has been used up." };
  }
  const amount = Math.round(
    promo.type === "percent" ? base * (1 - Number(promo.value) / 100) : base - Number(promo.value),
  );
  if (amount < 1) return { error: "That code can't cover the full price." };
  return { amount };
}

const view = (payment: Record<string, unknown>) => ({
  reference: payment.reference,
  status: payment.status,
  plan: payment.plan,
  amount: payment.amount,
  currency: payment.currency,
  phone: payment.phone,
  email: payment.email,
  reason: payment.failure_reason,
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const sb = db();
  const promoParam = req.method === "GET" ? new URL(req.url).searchParams.get("promo") : null;
  if (promoParam) {
    const amounts: Record<string, number> = {};
    let error = "That code isn't valid.";
    for (const id of Object.keys(PLANS) as PlanId[]) {
      const result = await quote(sb, promoParam, id);
      if ("amount" in result) amounts[id] = result.amount;
      else error = result.error;
    }
    return Object.keys(amounts).length
      ? json({ valid: true, amounts })
      : json({ valid: false, error });
  }

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth } = token ? await sb.auth.getUser(token) : { data: { user: null } };
  const user = auth.user;
  if (!user) return json({ error: "Sign in to pay." }, 401);

  try {
    if (req.method === "GET") {
      const reference = new URL(req.url).searchParams.get("reference") ?? "";
      const { data: payment } = await sb
        .from("payments")
        .select("*")
        .eq("reference", reference)
        .eq("user_id", user.id)
        .maybeSingle();
      if (!payment || !reference.startsWith("LP-")) {
        return json({ error: "Payment not found." }, 404);
      }
      const fresh =
        payment.status === "pending" && Date.now() - Date.parse(payment.created_at) > 5000
          ? await settleLipila(reference)
          : payment;
      return json(view(fresh ?? payment));
    }
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

    const body: unknown = await req.json().catch(() => null);
    if (!isRecordValue(body)) return json({ error: "Invalid payment request." }, 400);
    const planId = body.plan as PlanId;
    const plan = PLANS[planId];
    if (!plan) return json({ error: "That plan can't be paid for here." }, 400);
    const phone = parsePhone(String(body.phone ?? ""));
    if (!phone) return json({ error: "Enter a valid MTN, Airtel or Zamtel number." }, 400);
    const email = String(body.email || user.email || "").trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return json({ error: "Enter a valid email for your receipt." }, 400);
    }

    let amount = await planAmount(sb, planId);
    const promo = body.promo ? String(body.promo).trim().toUpperCase() : null;
    if (promo) {
      const result = await quote(sb, promo, planId);
      if ("error" in result) return json({ error: result.error }, 400);
      amount = result.amount;
    }

    const since = new Date(Date.now() - 3 * 60_000).toISOString();
    const { data: open } = await sb
      .from("payments")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .eq("plan", planId)
      .eq("amount", amount)
      .eq("phone", phone.local)
      .like("reference", "LP-%")
      .gte("created_at", since)
      .limit(1)
      .maybeSingle();
    if (open) return json(view(open));

    const reference = `LP-${crypto.randomUUID()}`;
    const { error: insertError } = await sb.from("payments").insert({
      user_id: user.id,
      plan: planId,
      amount,
      currency: plan.currency,
      promo_code: promo,
      operator: phone.operator,
      phone: phone.local,
      email,
      reference,
    });
    if (insertError) throw insertError;

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    if (!supabaseUrl) throw new Error("SUPABASE_URL is not set");
    const result = await lipilaRequest("/collections/mobile-money", {
      method: "POST",
      headers: {
        callbackUrl: `${supabaseUrl}/functions/v1/lipila-webhook`,
      },
      body: JSON.stringify({
        referenceId: reference,
        amount,
        narration: `Instay Homes ${plan.name}`,
        accountNumber: `260${phone.local.slice(1)}`,
        currency: plan.currency,
        email,
        referenceData: `Instay Homes ${plan.name}`,
      }),
    });

    const responseBody = isRecordValue(result.body) ? result.body : null;
    const responseReference = responseBody?.referenceId;
    if (!result.ok && result.status < 500) {
      const reason =
        typeof responseBody?.message === "string"
          ? responseBody.message
          : "We couldn't send the payment request.";
      await sb.rpc("fail_payment", { p_reference: reference, p_reason: reason });
    } else if (!responseBody) {
      console.error("Lipila returned no readable collection response", {
        status: result.status,
        reference,
      });
    } else {
      if (typeof responseReference === "string" && responseReference) {
        const { error: referenceError } = await sb
          .from("payments")
          .update({ provider_reference: responseReference })
          .eq("reference", reference)
          .eq("status", "pending");
        if (referenceError) throw referenceError;
      }

      const status =
        typeof responseBody.status === "string" ? responseBody.status.toLowerCase() : "";
      if (status === "failed") {
        await sb.rpc("fail_payment", {
          p_reference: reference,
          p_reason:
            typeof responseBody.message === "string"
              ? responseBody.message
              : "The payment request failed.",
        });
      } else if (status === "successful") {
        await settleLipila(reference);
      }
    }

    const { data: payment, error: readError } = await sb
      .from("payments")
      .select("*")
      .eq("reference", reference)
      .single();
    if (readError) throw readError;
    return json(view(payment));
  } catch (error) {
    console.error("Lipila payment request failed", {
      method: req.method,
      error: error instanceof Error ? error.message : String(error),
    });
    return json(
      {
        error:
          req.method === "POST"
            ? "We couldn't confirm whether the payment request started. Check your phone for a prompt before trying again."
            : "We couldn't check the payment status just now. Try again shortly.",
      },
      500,
    );
  }
});
