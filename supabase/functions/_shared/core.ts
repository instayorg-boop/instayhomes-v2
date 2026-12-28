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

/** Zambian mobile number -> { local: "0971234567", operator } or null. A number whose prefix we don't
 *  know yet needs the network the student picked (`chosen`). Same rules as src/lib/mobile-money.ts. */
export function parsePhone(input: string, chosen?: unknown) {
  const d = input.replace(/\D/g, "").replace(/^260/, "").replace(/^0/, "");
  if (!/^[579]\d{8}$/.test(d)) return null;
  // 09x and 07x are the older ranges, 05x the ones ZICTA added at the end of 2024.
  const known: Record<string, string> = { "5": "zamtel", "6": "mtn", "7": "airtel" };
  const picked = ["mtn", "airtel", "zamtel"].find((name) => name === chosen);
  const operator = known[d[1]] ?? picked ?? null;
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
  phone: "+260 779 722 215",
  email: "hello@instayhomes.com",
  hours: "Monday to Saturday, 8am to 8pm",
};

function receiptFacts(p: Record<string, any>, endsAt: string) {
  const plan = PLANS[p.plan as PlanId]?.name ?? String(p.plan ?? "");
  const sym = p.currency === "USD" ? "$" : "K";
  const money = (n: number) => `${sym}${Number(n).toLocaleString("en-US")}`;
  const phone = p.phone ? parsePhone(String(p.phone)) : null;
  const walletNames: Record<string, string> = {
    mtn: "MTN MoMo",
    airtel: "Airtel Money",
    zamtel: "Zamtel Kwacha",
  };
  const wallet = phone ? walletNames[phone.operator] : null;
  return {
    plan,
    total: money(p.amount),
    description: "30 days of landlord contact, no auto-renew",
    method:
      p.method === "card"
        ? "Card"
        : wallet && phone
          ? `${wallet} ending ${phone.local.slice(-4)}`
          : "Mobile money",
    date: fmtDate(p.completed_at ?? new Date().toISOString()),
    until: fmtDate(endsAt),
  };
}

export function receiptText(p: Record<string, any>, endsAt: string) {
  const f = receiptFacts(p, endsAt);
  const firstName = String(p.name ?? "")
    .trim()
    .split(/\s+/)[0];
  return `${firstName ? `You're all set, ${firstName}` : "You're all set"}

Thanks for your payment. You can message every landlord on Instay Homes on WhatsApp until ${f.until}.

Find a place: https://instayhomes.com

Amount paid: ${f.total}
Date paid: ${f.date}
Paid with: ${f.method}

Summary
${f.plan.startsWith("Instay ") ? f.plan : `Instay Plus, ${f.plan}`}
${f.description}
${f.total}
Total paid: ${f.total}

Receipt number: ${p.reference}

Covered by our Money-back Promise. If a home turns out fake, already taken or not as shown, report it within 30 days and choose a refund or 30 free days. How it works: https://instayhomes.com/claim

Questions about this payment? Reply to this email, or call or WhatsApp us on ${BIZ.phone}, ${BIZ.hours}.

${BIZ.name} · ${BIZ.reg}
${BIZ.address}
${BIZ.email} · instayhomes.com

You are receiving this because you made a payment on instayhomes.com.
Access lasts 30 days and does not renew by itself.
`;
}

export function receiptHtml(p: Record<string, any>, endsAt: string) {
  const f = receiptFacts(p, endsAt);
  const firstName = String(p.name ?? "")
    .trim()
    .split(/\s+/)[0];
  const planName = f.plan.startsWith("Instay ") ? f.plan : `Instay Plus, ${f.plan}`;
  return `<!doctype html>
<!--
  Instay Homes payment receipt email: final design, rendered with sample data.
  For the developer / AI agent making the change:
  - Match this HTML exactly. It is generated by receiptHtml() in _shared.ts (supabase edge functions).
  - Sample values to replace with real ones: Marc (first name), K199 (amount), 10 December 2026 (date paid),
    9 January 2027 (access end date), Airtel Money ending 3456 (wallet + last 4 digits),
    "Instay Plus, Self-service" (plan), INS-7KQ2-48XD (receipt number).
  - Images are hosted at https://instayhomes.com/email/ : logo.png, icon-verified.png, icon-shield.png, icon-whatsapp.png
    (files are in email-assets/ of instay-receipt-email.zip). Gmail/Outlook do not show SVG, so keep PNGs.
  - Keep the table layout and inline styles: email apps strip most CSS.
-->
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<title>Receipt ${esc(String(p.reference ?? ""))}</title>
<style>
  @media (max-width:520px){
    .card{padding:24px 16px !important}
    .fact{display:block !important;width:100% !important;padding:12px 0 0 !important}
  }
</style></head>
<body style="margin:0;padding:0;background:#f7f6f5;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:20px;color:#232323;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f7f6f5">Payment of ${esc(f.total)} received. You can message landlords until ${esc(f.until)}.&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6f5"><tr><td align="center" style="padding:24px 12px 32px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">

<tr><td align="center" style="padding:0 0 20px;text-align:center"><img src="https://instayhomes.com/email/logo.png" width="155" height="36" alt="Instay Homes" style="display:block;border:0;outline:none;text-decoration:none;width:155px;height:36px;margin:0 auto"></td></tr>

<tr><td class="card" style="background:#ffffff;border:1px solid #e7e6e4;border-radius:16px;padding:32px 24px 24px">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="text-align:center">
    <img src="https://instayhomes.com/email/icon-verified.png" width="48" height="48" alt="" style="display:block;border:0;outline:none;text-decoration:none;width:48px;height:48px;margin:0 auto">
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:16px auto 0"><tr><td style="background:#eef7f1;border:1px solid #cfe6d8;border-radius:6px;padding:2px 6px;font-size:12px;line-height:16px;font-weight:500;color:#1f6b44">Payment received</td></tr></table>
    <h1 style="margin:12px 0 0;font-family:Poppins,Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:22px;line-height:28px;font-weight:500;letter-spacing:-0.03em;color:#232323">You&#39;re all set${firstName ? `, ${esc(firstName)}` : ""}</h1>
    <p style="margin:8px auto 0;max-width:380px;font-size:14px;line-height:22px;color:#4a4a4a">Thanks for your payment. You can message every landlord on Instay Homes on WhatsApp until <span style="font-weight:600;color:#232323;white-space:nowrap">${esc(f.until)}</span>.</p>
  </td></tr></table>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 0"><tr><td align="center" height="44" style="height:44px;border-radius:999px;background:#c41e45">
    <a href="https://instayhomes.com" style="display:block;line-height:44px;text-align:center;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:999px">Find a place</a>
  </td></tr></table>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 0;border-top:1px solid #e7e6e4"><tr>
    <td class="fact" valign="top" width="33%" style="padding:16px 12px 0 0"><div style="font-size:12px;line-height:16px;font-weight:500;color:#757575">Amount paid</div><div style="margin-top:4px;font-size:14px;line-height:20px;font-weight:500;color:#232323;font-variant-numeric:tabular-nums">${esc(f.total)}</div></td><td class="fact" valign="top" width="33%" style="padding:16px 12px 0 0"><div style="font-size:12px;line-height:16px;font-weight:500;color:#757575">Date paid</div><div style="margin-top:4px;font-size:14px;line-height:20px;font-weight:500;color:#232323;font-variant-numeric:tabular-nums">${esc(f.date)}</div></td><td class="fact" valign="top" width="33%" style="padding:16px 0 0 0"><div style="font-size:12px;line-height:16px;font-weight:500;color:#757575">Paid with</div><div style="margin-top:4px;font-size:14px;line-height:20px;font-weight:500;color:#232323;font-variant-numeric:tabular-nums">${esc(f.method)}</div></td>
  </tr></table>

  <div style="margin:24px 0 8px;font-size:14px;line-height:20px;font-weight:600;letter-spacing:-0.006em;color:#232323">Summary</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e7e6e4;border-radius:12px;border-collapse:separate">
    <tr>
      <td style="padding:12px 0 12px 16px;font-size:14px;line-height:20px;font-weight:500;color:#232323">${esc(planName)}<div style="font-size:13px;line-height:18px;font-weight:400;color:#757575">${esc(f.description)}</div></td>
      <td align="right" valign="top" style="padding:12px 16px 12px 12px;font-size:14px;line-height:20px;color:#232323;white-space:nowrap;font-variant-numeric:tabular-nums">${esc(f.total)}</td>
    </tr>
    <tr>
      <td style="padding:12px 0 12px 16px;border-top:1px solid #e7e6e4;background:#f4f3f1;border-radius:0 0 0 11px;font-size:14px;line-height:20px;font-weight:600;color:#232323">Total paid</td>
      <td align="right" style="padding:12px 16px 12px 12px;border-top:1px solid #e7e6e4;background:#f4f3f1;border-radius:0 0 11px 0;font-family:Poppins,Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:20px;font-weight:500;letter-spacing:-0.02em;color:#232323;white-space:nowrap;font-variant-numeric:tabular-nums">${esc(f.total)}</td>
    </tr>
  </table>
  <p style="margin:8px 0 0;font-size:12px;line-height:16px;color:#757575">Receipt number <span style="color:#232323;font-variant-numeric:tabular-nums">${esc(String(p.reference ?? ""))}</span></p>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;background:#eef7f1;border:1px solid #cfe6d8;border-radius:12px"><tr>
    <td valign="top" width="16" style="padding:14px 0 12px 12px"><img src="https://instayhomes.com/email/icon-shield.png" width="16" height="16" alt="" style="display:block;border:0;outline:none;text-decoration:none;width:16px;height:16px"></td>
    <td style="padding:12px 12px 12px 8px;font-size:13px;line-height:20px;color:#4a4a4a">
      <span style="font-weight:600;color:#1f6b44">Covered by our Money-back Promise.</span> If a home turns out fake, already taken or not as shown, report it within 30 days and choose a refund or 30 free days. <a href="https://instayhomes.com/claim" style="font-weight:500;color:#1f6b44;text-decoration:underline">How it works</a>
    </td>
  </tr></table>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;border-top:1px solid #e7e6e4"><tr>
    <td valign="top" width="16" style="padding:18px 8px 0 0"><img src="https://instayhomes.com/email/icon-whatsapp.png" width="16" height="16" alt="" style="display:block;border:0;outline:none;text-decoration:none;width:16px;height:16px"></td>
    <td style="padding:16px 0 0;font-size:13px;line-height:20px;color:#757575">Questions about this payment? Reply to this email, or call or WhatsApp us on <span style="font-weight:500;color:#232323;white-space:nowrap;font-variant-numeric:tabular-nums">${BIZ.phone}</span>, ${BIZ.hours}.</td>
  </tr></table>
</td></tr>

<tr><td align="center" style="padding:20px 12px 0;text-align:center;font-size:12px;line-height:18px;color:#757575">
${BIZ.name} &middot; ${BIZ.reg}<br>${BIZ.address}<br>
<a href="mailto:${BIZ.email}" style="color:#757575">${BIZ.email}</a> &middot; <a href="https://instayhomes.com" style="color:#757575">instayhomes.com</a><br><br>
You are receiving this because you made a payment on instayhomes.com.<br>Access lasts 30 days and does not renew by itself.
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
