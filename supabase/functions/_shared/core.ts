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

export function receiptHtml(p: Record<string, any>, endsAt: string, standalone: boolean) {
  const plan = PLANS[p.plan as PlanId]?.name ?? p.plan;
  const amount = `${p.currency === "USD" ? "$" : "K"}${Number(p.amount).toLocaleString("en-US")}`;
  const row = (k: string, v: string) =>
    `<tr><td style="padding:10px 0;color:#7a7a7a;font-size:14px;border-top:1px solid #e8e6e4">${k}</td><td style="padding:10px 0;text-align:right;font-size:14px;font-weight:500;color:#232323;border-top:1px solid #e8e6e4">${v}</td></tr>`;
  return `<!doctype html><html><body style="margin:0;background:#f7f6f5;font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif;color:#232323">
<div style="max-width:520px;margin:0 auto;padding:32px 16px">
<div style="font-family:Poppins,Inter,sans-serif;font-weight:600;font-size:20px;color:#d0214a;margin-bottom:20px">Instay Homes</div>
<div style="background:#fff;border:1px solid #e8e6e4;border-radius:16px;padding:28px">
<div style="display:inline-block;background:#e9f5ee;color:#1e7a4a;font-size:12px;font-weight:600;padding:4px 10px;border-radius:6px">Payment received</div>
<h1 style="font-family:Poppins,Inter,sans-serif;font-size:22px;line-height:1.3;margin:14px 0 6px">You're in. Your access is active.</h1>
<p style="margin:0 0 20px;color:#5a5a5a;font-size:15px;line-height:1.5">Thank you${p.name ? ", " + esc(p.name) : ""}. You can contact every landlord on Instay Homes until <b>${fmtDate(endsAt)}</b>.</p>
<table style="width:100%;border-collapse:collapse">
${row("Receipt no.", esc(p.reference))}${row("Plan", esc(plan))}${row("Paid with", `Mobile money ${p.phone ? "+260 " + esc(String(p.phone).replace(/^0/, "")) : ""}`)}${row("Date", fmtDate(p.completed_at ?? new Date().toISOString()))}${row("Access until", fmtDate(endsAt))}
<tr><td style="padding:14px 0 0;border-top:1px solid #232323;font-weight:600">Total paid</td><td style="padding:14px 0 0;border-top:1px solid #232323;text-align:right;font-weight:600;font-size:18px">${amount}</td></tr>
</table>
${standalone ? "" : `<a href="https://instayhomes.com/search" style="display:block;margin-top:24px;background:#d0214a;color:#fff;text-align:center;text-decoration:none;font-weight:600;font-size:15px;padding:13px;border-radius:8px">Find a home</a>`}
</div>
<p style="color:#8a8a8a;font-size:12px;line-height:1.5;margin:18px 4px 0">Paid to Instay Homes Limited. Access lasts 30 days and does not renew by itself. Questions? Just reply to this email.</p>
</div></body></html>`;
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

/** Builds the receipt (body + attachment) and hands it to Resend. */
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
      subject: `Your Instay Homes receipt ${p.reference}`,
      html: receiptHtml(p, endsAt, false),
      attachments: [
        { filename: `receipt-${p.reference}.html`, content: btoa(unescape(encodeURIComponent(receiptHtml(p, endsAt, true)))) },
      ],
    }),
  });
  return { ok: res.ok, status: res.status, body: await res.text(), from };
}
