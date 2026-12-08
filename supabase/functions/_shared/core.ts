// Shared by the `payments` and `lenco-webhook` edge functions. Secrets (set in Supabase, never in
// the repo): LENCO_API_TOKEN, RESEND_API_KEY, RECEIPT_FROM (e.g. "Instay Homes <receipts@yourdomain>").
import { createClient } from "npm:@supabase/supabase-js@2";

export const LENCO_BASE = "https://api.lenco.co/access/v2";
export const PLANS = {
  "self-service": { name: "Self-service", amount: 199, currency: "ZMW" },
  assisted: { name: "Assisted", amount: 399, currency: "ZMW" },
} as const;
export type PlanId = keyof typeof PLANS;

/** What a plan costs right now: the admin-set price, or the built-in one if the table can't be read. */
export async function planAmount(sb: ReturnType<typeof db>, id: PlanId): Promise<number> {
  const { data } = await sb.from("plan_prices").select("amount").eq("plan", id).maybeSingle();
  const n = Number(data?.amount);
  return Number.isFinite(n) && n >= 1 ? n : PLANS[id].amount;
}

export const db = () =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

export const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type, apikey, x-client-info",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "content-type": "application/json" },
  });

export async function lenco(path: string, init?: RequestInit) {
  const token = Deno.env.get("LENCO_API_TOKEN");
  if (!token) throw new Error("LENCO_API_TOKEN is not set");
  const res = await fetch(LENCO_BASE + path, {
    ...init,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
  });
  const body = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, body };
}

/** Zambian mobile number -> { local: "0971234567", operator } or null. */
export function parsePhone(input: string) {
  const d = input.replace(/\D/g, "").replace(/^260/, "").replace(/^0/, "");
  if (!/^\d{9}$/.test(d)) return null;
  const p = d.slice(0, 2);
  const operator = ["96", "76"].includes(p)
    ? "mtn"
    : ["97", "77"].includes(p)
      ? "airtel"
      : ["95", "75"].includes(p)
        ? "zamtel"
        : null;
  return operator ? { local: "0" + d, operator } : null;
}

/**
 * Asks Lenco for the truth about a payment and updates our records. Never trusts a webhook body.
 * Idempotent: webhook retries and polling can both call it.
 */
export async function settle(reference: string) {
  const sb = db();
  const { data: pay } = await sb.from("payments").select("*").eq("reference", reference).maybeSingle();
  if (!pay) return null;
  if (pay.status !== "pending") return pay;
  const res = await lenco(`/collections/status/${encodeURIComponent(reference)}`);
  const c = res.body?.data;
  if (!res.ok || !c) {
    // Lenco has no record after 15 minutes: the prompt never reached the phone.
    if (res.status === 404 && Date.now() - Date.parse(pay.created_at) > 15 * 60_000) {
      await sb.rpc("fail_payment", { p_reference: reference, p_reason: "The payment request expired." });
    }
    return (await sb.from("payments").select("*").eq("reference", reference).single()).data;
  }
  if (c.status === "successful") {
    if (Number(c.amount) !== Number(pay.amount) || c.currency !== pay.currency) {
      console.error("AMOUNT MISMATCH, not granting access", { reference, got: c.amount, c: c.currency });
    } else {
      const { data: granted } = await sb.rpc("confirm_payment", {
        p_reference: reference,
        p_provider_reference: c.lencoReference ?? null,
      });
      if (granted) {
        const task = sendReceipt(reference).catch((e) => console.error("receipt failed", e));
        // @ts-ignore EdgeRuntime exists on Supabase edge functions
        if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(task);
        else await task;
      }
    }
  } else if (c.status === "failed") {
    await sb.rpc("fail_payment", {
      p_reference: reference,
      p_reason: c.reasonForFailure || "The payment was declined or not approved.",
    });
  }
  return (await sb.from("payments").select("*").eq("reference", reference).single()).data;
}

/* ── Receipt email: same calm look as the site (warm grey page, white card, brand red). ── */
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lusaka" });

// Business details shown on every receipt (same as the website footer and Terms).
const BIZ = {
  name: "Instay Homes Limited",
  reg: "PACRA company no. 120261049684",
  address: "Kabanana 20/81, Kabanana, Lusaka, Zambia",
  phone: "+260 77972215",
  email: "hello@instayhomes.com",
  hours: "Monday to Saturday, 8am to 8pm",
};

function receiptFacts(p: Record<string, any>, endsAt: string) {
  const plan = PLANS[p.plan as PlanId]?.name ?? p.plan;
  const sym = p.currency === "USD" ? "$" : "K";
  const money = (n: number) => `${sym}${Number(n).toLocaleString("en-US")}`;
  return {
    plan,
    total: money(p.amount),
    description: `Instay Homes access, ${plan} plan (30 days)`,
    method: `Mobile money${p.phone ? " +260 " + String(p.phone).replace(/^0/, "") : ""}`,
    date: fmtDate(p.completed_at ?? new Date().toISOString()),
    until: fmtDate(endsAt),
  };
}

export function receiptText(p: Record<string, any>, endsAt: string) {
  const f = receiptFacts(p, endsAt);
  return `Payment receipt - Instay Homes

${p.name ? "Hi " + p.name + ",\n\n" : ""}We have received your payment of ${f.total}. Thank you. You can contact every landlord on Instay Homes until ${f.until}.

Receipt number: ${p.reference}
Date: ${f.date}
Description: ${f.description}
Paid with: ${f.method}
Total paid: ${f.total}
Access until: ${f.until}

Questions about this payment? Reply to this email, call or WhatsApp ${BIZ.phone} (${BIZ.hours}).

${BIZ.name}, ${BIZ.reg}
${BIZ.address}
You are receiving this because you made a payment on instayhomes.com. Access lasts 30 days and does not renew by itself.
`;
}

export function receiptHtml(p: Record<string, any>, endsAt: string) {
  const f = receiptFacts(p, endsAt);
  // Site design: Poppins for headings and the amount, Inter for the rest (system fonts when the
  // mail app has neither), weights 400/500/600 only, 1px borders, no shadows.
  const sans = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const display = "Poppins,Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const row = (k: string, v: string) =>
    `<tr><td style="padding:10px 0;color:#757575;font-size:13px;line-height:20px;border-top:1px solid #e7e6e4">${k}</td><td style="padding:10px 0;text-align:right;font-size:14px;line-height:20px;font-weight:500;color:#232323;border-top:1px solid #e7e6e4">${v}</td></tr>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt ${esc(p.reference)}</title></head>
<body style="margin:0;padding:0;background:#f7f6f5;font-family:${sans};font-size:14px;line-height:20px;color:#232323">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f7f6f5">We received your payment of ${f.total}. Receipt ${esc(p.reference)}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6f5"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td align="center" style="padding:28px 4px 24px;text-align:center;font-family:${display};font-size:18px;line-height:24px;font-weight:500;letter-spacing:-0.025em;color:#c41e45">Instay Homes</td></tr>
<tr><td style="background:#ffffff;border:1px solid #e7e6e4;border-radius:16px;padding:24px">
<span style="display:inline-block;background:#e8f3ec;border:1px solid #c9e3d3;color:#1f6b44;border-radius:6px;padding:2px 8px;font-size:12px;line-height:16px;font-weight:500">Payment received</span>
<p style="margin:14px 0 0;font-family:${display};font-size:28px;line-height:36px;font-weight:500;letter-spacing:-0.03em;color:#232323">${f.total}</p>
<p style="margin:2px 0 18px;font-size:13px;line-height:20px;color:#757575">Paid on ${f.date}</p>
<p style="margin:0 0 16px;font-size:14px;line-height:22px;color:#4a4a4a">${p.name ? "Hi " + esc(p.name) + ", we" : "We"} have received your payment. Thank you.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px"><tr><td style="background:#f1f0ee;border-radius:8px;padding:8px 12px;font-size:13px;line-height:20px;font-weight:500;color:#232323">You can contact every landlord on Instay Homes until ${f.until}.</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
${row("Receipt number", esc(p.reference))}${row("Description", esc(f.description))}${row("Paid with", esc(f.method))}${row("Access until", f.until)}
<tr><td style="padding:12px 0 0;border-top:1px solid #232323;font-size:15px;line-height:20px;font-weight:600">Total paid</td><td style="padding:12px 0 0;border-top:1px solid #232323;text-align:right;font-size:15px;line-height:20px;font-weight:600">${f.total}</td></tr>
</table>
<p style="margin:20px 0 0;font-size:13px;line-height:20px;color:#757575">Questions about this payment? Reply to this email, or call or WhatsApp us on ${BIZ.phone} (${BIZ.hours}).</p>
</td></tr>
<tr><td align="center" style="padding:16px 6px 0;text-align:center;font-size:12px;line-height:18px;color:#757575">
${BIZ.name} &middot; ${BIZ.reg}<br>${BIZ.address}<br>
<a href="mailto:${BIZ.email}" style="color:#757575">${BIZ.email}</a> &middot; <a href="https://instayhomes.com" style="color:#757575">instayhomes.com</a><br>
You are receiving this because you made a payment on instayhomes.com. Access lasts 30 days and does not renew by itself.
</td></tr>
</table></td></tr></table></body></html>`;
}

export async function sendReceipt(reference: string) {
  const sb = db();
  // Claim the send so a webhook retry plus polling can never email twice.
  const { data: claimed } = await sb
    .from("payments")
    .update({ receipt_sent_at: new Date().toISOString() })
    .eq("reference", reference)
    .eq("status", "succeeded")
    .is("receipt_sent_at", null)
    .select("*")
    .maybeSingle();
  if (!claimed) return;
  const { data: sub } = await sb.from("subscriptions").select("ends_at").eq("payment_id", claimed.id).single();
  const { data: prof } = await sb.from("profiles").select("name").eq("id", claimed.user_id).maybeSingle();
  const p = { ...claimed, name: (prof?.name ?? "").split(" ")[0] };
  const res = await deliverReceipt(p, sub!.ends_at, claimed.email);
  if (!res.ok) {
    console.error("Resend error", res.status, res.body);
    await sb.from("payments").update({ receipt_sent_at: null }).eq("id", claimed.id);
  }
}

/** Hands the receipt to Resend: HTML plus a plain-text copy, no attachment, replies go to the team. */
export async function deliverReceipt(p: Record<string, any>, endsAt: string, to: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("RECEIPT_FROM") ?? "Instay Homes <onboarding@resend.dev>";
  if (!key) return { ok: false, status: 0, body: "RESEND_API_KEY is not set", from };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: BIZ.email,
      subject: `Receipt for your Instay Homes payment (${p.reference})`,
      html: receiptHtml(p, endsAt),
      text: receiptText(p, endsAt),
    }),
  });
  return { ok: res.ok, status: res.status, body: await res.text(), from };
}
