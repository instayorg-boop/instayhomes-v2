// Shared by the `payments` and `lenco-webhook` edge functions. Secrets (set in Supabase, never in
// the repo): LENCO_API_TOKEN, RESEND_API_KEY, RECEIPT_FROM (e.g. "Instay Homes <receipts@yourdomain>").
import { createClient } from "npm:@supabase/supabase-js@2";

export const LENCO_BASE = "https://api.lenco.co/access/v2";
export const PLANS = {
  "self-service": { name: "Self-service", amount: 199, currency: "ZMW" },
  assisted: { name: "Assisted", amount: 399, currency: "ZMW" },
} as const;
export type PlanId = keyof typeof PLANS;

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
  const font = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const row = (k: string, v: string) =>
    `<tr><td style="padding:9px 0;color:#6b6b6b;font-size:14px;border-top:1px solid #ececec">${k}</td><td style="padding:9px 0;text-align:right;font-size:14px;color:#222;border-top:1px solid #ececec">${v}</td></tr>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt ${esc(p.reference)}</title></head>
<body style="margin:0;padding:0;background:#f6f5f4;font-family:${font};color:#222">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f6f5f4">We received your payment of ${f.total}. Receipt ${esc(p.reference)}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f5f4"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 4px 14px;font-size:18px;font-weight:700;color:#c41e45">Instay Homes</td></tr>
<tr><td style="background:#ffffff;border:1px solid #e6e4e2;border-radius:14px;padding:28px 26px">
<p style="margin:0;font-size:13px;color:#6b6b6b">Payment receipt</p>
<p style="margin:4px 0 0;font-size:30px;line-height:1.2;font-weight:700;color:#222">${f.total}</p>
<p style="margin:6px 0 18px;font-size:14px;color:#1e7a4a;font-weight:600">Paid on ${f.date}</p>
<p style="margin:0 0 18px;font-size:15px;line-height:1.55;color:#444">${p.name ? "Hi " + esc(p.name) + ", we" : "We"} have received your payment. Thank you. You can contact every landlord on Instay Homes until <strong>${f.until}</strong>.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
${row("Receipt number", esc(p.reference))}${row("Description", esc(f.description))}${row("Paid with", esc(f.method))}${row("Access until", f.until)}
<tr><td style="padding:13px 0 0;border-top:2px solid #222;font-size:15px;font-weight:700">Total paid</td><td style="padding:13px 0 0;border-top:2px solid #222;text-align:right;font-size:15px;font-weight:700">${f.total}</td></tr>
</table>
<p style="margin:22px 0 0;font-size:14px;line-height:1.55;color:#444">Questions about this payment? Reply to this email, or call or WhatsApp us on ${BIZ.phone} (${BIZ.hours}).</p>
</td></tr>
<tr><td style="padding:16px 6px 0;font-size:12px;line-height:1.6;color:#8a8a8a">
${BIZ.name} &middot; ${BIZ.reg}<br>${BIZ.address}<br>
<a href="mailto:${BIZ.email}" style="color:#8a8a8a">${BIZ.email}</a> &middot; <a href="https://instayhomes.com" style="color:#8a8a8a">instayhomes.com</a><br>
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
