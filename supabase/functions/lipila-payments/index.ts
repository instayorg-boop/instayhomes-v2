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
import {
  errorText,
  providerReason,
  recordPaymentFailure,
  unverifiedUserId,
  type FailureContext,
  type FailureStage,
} from "../_shared/payment-failures.ts";

/**
 * Card checkout is paused while Lipila looks into card payments that were charged but reported
 * as pending or failed. Status checks for existing card payments keep working; only new card
 * payments are refused. Set to false (and CARD_PAYMENTS_PAUSED in src/lib/payment-provider.ts)
 * to turn cards back on.
 */
const CARD_PAYMENTS_PAUSED = true;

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

const view = (payment: Record<string, unknown>, redirectUrl: string | null = null) => ({
  reference: payment.reference,
  method: payment.method,
  redirectUrl,
  status: payment.status,
  plan: payment.plan,
  amount: payment.amount,
  currency: payment.currency,
  phone: payment.phone,
  email: payment.email,
  reason: payment.failure_reason,
});

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";

/** Billing details Lipila requires for a card collection. Never stored: only passed through. */
function parseCardCustomer(raw: unknown) {
  if (!isRecordValue(raw)) return null;
  const firstName = text(raw.firstName, 60);
  const lastName = text(raw.lastName, 60);
  const address = text(raw.address, 120);
  const city = text(raw.city, 60);
  const zip = text(raw.zip, 12);
  const country = text(raw.country || "ZM", 2).toUpperCase();
  let digits = String(raw.phone ?? "").replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `260${digits.slice(1)}`;
  if (!firstName || !lastName || !address || !city || !zip) return null;
  if (!/^[A-Z]{2}$/.test(country) || !/^\d{9,15}$/.test(digits)) return null;
  return { firstName, lastName, address, city, zip, country, phone: digits };
}

/** Only follow an HTTPS checkout link from Lipila's response. */
function checkoutUrl(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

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
  // The anon key is not a person's sign-in, so treat it like no token.
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const personToken = token && token !== anonKey ? token : "";
  const { data: auth, error: authError } = personToken
    ? await sb.auth.getUser(personToken)
    : { data: { user: null }, error: null };
  const user = auth.user;

  // Everything known about this attempt so far, saved with the reason if it fails.
  const attempt: FailureContext = {};
  const refuse = async (
    stage: FailureStage,
    error: string,
    status: number,
    reason: string = error,
  ) => {
    if (req.method === "POST") await recordPaymentFailure(sb, stage, reason, status, attempt);
    return json({ error }, status);
  };

  if (!user) {
    attempt.claimedUserId = personToken ? unverifiedUserId(personToken) : null;
    return refuse(
      "auth",
      "Sign in to pay.",
      401,
      personToken
        ? `Sign-in was rejected (it may have expired): ${authError?.message ?? "no user for this token"}`
        : "No sign-in was sent with the payment request.",
    );
  }
  attempt.userId = user.id;
  attempt.email = user.email ?? null;
  let rowCreated = false;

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
    if (!isRecordValue(body)) {
      return refuse(
        "request",
        "Invalid payment request.",
        400,
        "The request body wasn't readable JSON.",
      );
    }
    const planId = body.plan as PlanId;
    const isCard = body.method === "card";
    attempt.plan = typeof body.plan === "string" ? body.plan : null;
    attempt.method = isCard ? "card" : "mobile-money";
    attempt.phoneEntered = isCard ? null : String(body.phone ?? "");
    const plan = PLANS[planId];
    if (!plan) {
      return refuse(
        "request",
        "That plan can't be paid for here.",
        400,
        `Unknown plan "${String(body.plan ?? "").slice(0, 40)}".`,
      );
    }
    // Read the price first so a refused attempt is saved with what it would have cost.
    let amount = await planAmount(sb, planId);
    attempt.amount = amount;
    if (isCard && CARD_PAYMENTS_PAUSED) {
      return refuse(
        "validation",
        "Card payments are coming soon. Please pay with mobile money for now.",
        400,
      );
    }
    const phone = isCard ? null : parsePhone(String(body.phone ?? ""), body.network);
    if (!isCard && !phone) {
      return refuse(
        "validation",
        "Enter a valid MTN, Airtel or Zamtel number.",
        400,
        /^(\+?260|0)?[579]\d{8}$/.test(String(body.phone ?? "").replace(/[\s-]/g, ""))
          ? "The number's network isn't known and no network was picked."
          : "The number isn't a Zambian MTN, Airtel or Zamtel mobile number.",
      );
    }
    const customer = isCard ? parseCardCustomer(body.customer) : null;
    if (isCard && !customer) {
      return refuse("validation", "Fill in your name, phone, address, city and postal code.", 400);
    }
    const email = String(body.email || user.email || "").trim();
    attempt.email = email || attempt.email;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return refuse("validation", "Enter a valid email for your receipt.", 400);
    }

    const promo = body.promo ? String(body.promo).trim().toUpperCase() : null;
    attempt.promoCode = promo;
    if (promo) {
      const result = await quote(sb, promo, planId);
      if ("error" in result) return refuse("promo", result.error, 400);
      amount = result.amount;
      attempt.amount = amount;
    }

    // A recent identical mobile-money request is returned instead of prompting the phone twice.
    // The check and insert run as one locked step in the database, so two requests arriving at the
    // same instant cannot both create a payment. Card attempts always start fresh: the checkout
    // link is not stored.
    const reference = `LP-${crypto.randomUUID()}`;
    attempt.reference = reference;
    if (phone) {
      const { data: claim, error: claimError } = await sb.rpc("claim_mobile_payment", {
        p_user_id: user.id,
        p_plan: planId,
        p_amount: amount,
        p_currency: plan.currency,
        p_promo: promo,
        p_operator: phone.operator,
        p_phone: phone.local,
        p_email: email,
        p_reference: reference,
      });
      if (claimError) throw claimError;
      const row = Array.isArray(claim) ? claim[0] : claim;
      if (!row) throw new Error("claim_mobile_payment returned nothing");
      rowCreated = Boolean(row.created);
      if (!row.created) {
        const { data: open, error: openError } = await sb
          .from("payments")
          .select("*")
          .eq("id", row.payment_id)
          .single();
        if (openError) throw openError;
        return json(view(open));
      }
    } else {
      const { error: insertError } = await sb.from("payments").insert({
        user_id: user.id,
        plan: planId,
        amount,
        currency: plan.currency,
        promo_code: promo,
        method: "card",
        operator: null,
        phone: null,
        email,
        reference,
      });
      if (insertError) throw insertError;
      rowCreated = true;
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    if (!supabaseUrl) throw new Error("SUPABASE_URL is not set");
    const callbackHeaders = { callbackUrl: `${supabaseUrl}/functions/v1/lipila-webhook` };
    const siteUrl = (Deno.env.get("SITE_URL") ?? "https://instayhomes.com").replace(/\/+$/, "");
    const result =
      isCard && customer
        ? await lipilaRequest("/collections/card", {
            method: "POST",
            headers: callbackHeaders,
            body: JSON.stringify({
              customerInfo: {
                firstName: customer.firstName,
                lastName: customer.lastName,
                phoneNumber: customer.phone,
                city: customer.city,
                country: customer.country,
                address: customer.address,
                zip: customer.zip,
                email,
              },
              collectionRequest: {
                referenceId: reference,
                amount,
                narration: `Instay Homes ${plan.name}`,
                accountNumber: customer.phone,
                currency: plan.currency,
                backUrl: `${siteUrl}/plans`,
                referenceData: `Instay Homes ${plan.name}`,
              },
            }),
          })
        : await lipilaRequest("/collections/mobile-money", {
            method: "POST",
            headers: callbackHeaders,
            body: JSON.stringify({
              referenceId: reference,
              amount,
              narration: `Instay Homes ${plan.name}`,
              accountNumber: `260${phone!.local.slice(1)}`,
              currency: plan.currency,
              email,
              referenceData: `Instay Homes ${plan.name}`,
            }),
          });

    const responseBody = isRecordValue(result.body) ? result.body : null;
    const responseReference = responseBody?.referenceId;
    if (!result.ok && result.status < 500) {
      const reason =
        typeof responseBody?.message === "string" && responseBody.message.trim()
          ? responseBody.message
          : providerReason(result.status, result.body);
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

    if ((!result.ok && result.status >= 500) || !responseBody) {
      // Lipila broke or gave no readable answer. The prompt may still have been sent, so the
      // payment stays pending for the status checks; the reason is saved for the team.
      await recordPaymentFailure(
        sb,
        "provider",
        `No clear answer from Lipila when starting the payment, left pending: ${providerReason(result.status, result.body)}`,
        result.status,
        attempt,
      );
    }

    let redirectUrl: string | null = null;
    if (isCard) {
      redirectUrl = checkoutUrl(responseBody?.cardRedirectionUrl);
      if (!redirectUrl) {
        // No checkout page was opened, so no card was charged. Close the attempt rather than
        // leaving the customer waiting on a payment they cannot complete.
        await sb.rpc("fail_payment", {
          p_reference: reference,
          p_reason: "We couldn't open the secure card page.",
        });
      }
    }

    const { data: payment, error: readError } = await sb
      .from("payments")
      .select("*")
      .eq("reference", reference)
      .single();
    if (readError) throw readError;
    return json(view(payment, payment.status === "pending" ? redirectUrl : null));
  } catch (error) {
    console.error("Lipila payment request failed", {
      method: req.method,
      error: errorText(error),
    });
    if (req.method === "POST") {
      // Before the payments row exists nothing was sent to the phone. After it, the prompt may
      // have gone out, so the payment is left pending for the status checks to settle.
      if (!rowCreated) attempt.reference = null;
      await recordPaymentFailure(
        sb,
        rowCreated ? "unexpected" : "database",
        rowCreated
          ? `Error after the payment was saved, left pending: ${errorText(error)}`
          : `Error before the payment was saved: ${errorText(error)}`,
        500,
        attempt,
      );
    }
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
