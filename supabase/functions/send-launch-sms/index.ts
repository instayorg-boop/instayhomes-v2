// Texts the launch sign-up list (public.launch_signups) once, through Africa's Talking.
//
// Called only by the app server (src/lib/db/launch-sms.ts), which forwards the signed-in admin's
// session. Every check that decides whether a message goes out is made here, against the database:
//   - the caller is an admin AND an active team owner or manager
//   - every number with a country code is texted; a +260 number must be a full Zambian mobile
//   - a number that already has a 'launch' row in 'sending' or 'sent' is never texted again
//     (sign-ups agreed to one message), enforced by a unique index, not just this code
//   - "send" needs the recipient count the admin last saw, so a list that changed in between
//     is refused instead of texting people the admin didn't review
//
// Body: { mode: "preview" }
//     | { mode: "test", message, phone }      one message to one number, logged as 'test'
//     | { mode: "send", message, expectedCount }
//
// Deploy:  supabase functions deploy send-launch-sms --project-ref zkvrgedjueguagoxruye
// Secrets: see ../_shared/sms.ts

import { createClient } from "npm:@supabase/supabase-js@2";
import { isTextable, toE164Zambia } from "../_shared/phone.ts";
import { sendSms, smsConfig } from "../_shared/sms.ts";

// Same helpers as ../_shared/core.ts, kept here so this function doesn't bundle the payments code.
const db = () =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type, apikey, x-client-info",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "content-type": "application/json" },
  });

const MAX_MESSAGE = 306; // two SMS segments
const BATCH = 200; // per call, to stay well inside the Edge Function time limit

type Body = Record<string, unknown>;
type Sb = ReturnType<typeof db>;

const isRecord = (value: unknown): value is Body =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function cleanMessage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const message = value.replace(/\r\n/g, "\n").trim();
  return message.length >= 1 && message.length <= MAX_MESSAGE ? message : null;
}

async function verifyActor(sb: Sb, token: string) {
  const { data: auth, error } = await sb.auth.getUser(token);
  if (error || !auth.user)
    return { error: json({ error: "Your session is invalid or has expired." }, 401) };
  const { data: adminRole, error: roleError } = await sb
    .from("user_roles")
    .select("role")
    .eq("user_id", auth.user.id)
    .eq("role", "admin")
    .maybeSingle();
  if (roleError) return { error: json({ error: "Could not verify admin access." }, 500) };
  if (!adminRole) return { error: json({ error: "Admin access is required." }, 403) };
  const { data: member, error: memberError } = await sb
    .from("team_members")
    .select("name, role, status")
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (memberError) return { error: json({ error: "Could not verify team permissions." }, 500) };
  if (!member || member.status !== "active" || !["owner", "manager"].includes(member.role)) {
    return { error: json({ error: "Only an owner or manager can send launch messages." }, 403) };
  }
  return { userId: auth.user.id, name: String(member.name ?? auth.user.email ?? "Admin") };
}

/** Who on the list can still be texted, plus counts for the admin's review. */
async function recipients(sb: Sb) {
  const { data: signups, error } = await sb.from("launch_signups").select("phone");
  if (error) throw new Error(error.message);
  const { data: done, error: logError } = await sb
    .from("sms_send_log")
    .select("recipient_phone")
    .eq("kind", "launch")
    .in("status", ["sending", "sent"]);
  if (logError) throw new Error(logError.message);
  const already = new Set(done.map((r) => r.recipient_phone));
  // Sign-ups are stored in E.164 (the sign-up form requires it), country code included. Numbers
  // from every country are texted; ones that can't receive an SMS are counted and left out.
  const stored = [...new Set(signups.map((s) => s.phone.trim()))];
  const valid = stored.filter(isTextable);
  const pending = valid.filter((p) => !already.has(p));
  return {
    total: signups.length,
    otherCountry: valid.filter((p) => !p.startsWith("+260")).length,
    invalid: stored.length - valid.length,
    alreadySent: valid.length - pending.length,
    pending,
  };
}

async function handle(request: Request): Promise<Response> {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Sign in with an admin account to continue." }, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "The request body must be valid JSON." }, 400);
  }
  if (!isRecord(body)) return json({ error: "The request body must be an object." }, 400);

  const sb = db();
  const actor = await verifyActor(sb, token);
  if ("error" in actor) return actor.error!;

  const config = smsConfig();
  const mode = body["mode"];

  if (mode === "preview") {
    const list = await recipients(sb);
    return json({
      ok: true,
      config,
      total: list.total,
      otherCountry: list.otherCountry,
      invalid: list.invalid,
      alreadySent: list.alreadySent,
      pending: list.pending.length,
    });
  }

  if (mode !== "test" && mode !== "send") return json({ error: "Unknown mode." }, 400);

  const message = cleanMessage(body["message"]);
  if (!message) return json({ error: `Write a message of 1 to ${MAX_MESSAGE} characters.` }, 400);
  if (!config.devMode && !config.configured) {
    return json({ error: "AT_API_KEY is not set in Supabase Edge Function secrets." }, 503);
  }

  if (mode === "test") {
    const raw = body["phone"];
    const phone = typeof raw === "string" ? toE164Zambia(raw) : "";
    if (!isTextable(phone)) {
      return json(
        { error: "Enter a mobile number with its country code, or a Zambian number." },
        400,
      );
    }
    const result = await sendSms(phone, message);
    await sb.from("sms_send_log").insert({
      kind: "test",
      recipient_phone: phone,
      message,
      status: result.ok ? (result.dev ? "dev" : "sent") : "failed",
      provider_detail: result.detail ?? null,
      sent_by: actor.userId,
    });
    if (!result.ok) return json({ error: `The test message was not sent: ${result.detail}` }, 502);
    return json({ ok: true, dev: Boolean(result.dev) });
  }

  // mode === "send"
  const list = await recipients(sb);
  if (body["expectedCount"] !== list.pending.length) {
    return json(
      {
        error: `The list changed since you reviewed it: ${list.pending.length} numbers are waiting now. Review the count and send again.`,
      },
      409,
    );
  }

  const counts = { sent: 0, dev: 0, failed: 0, skipped: 0 };
  for (const phone of list.pending.slice(0, BATCH)) {
    // Claim the number first. The unique index turns a second claim into 23505: skip it.
    const { data: row, error: claimError } = await sb
      .from("sms_send_log")
      .insert({
        kind: "launch",
        recipient_phone: phone,
        message,
        status: "sending",
        sent_by: actor.userId,
      })
      .select("id")
      .single();
    if (claimError) {
      if (claimError.code !== "23505")
        console.error("send-launch-sms claim failed:", claimError.message);
      counts.skipped++;
      continue;
    }
    const result = await sendSms(phone, message);
    const status = result.ok ? (result.dev ? "dev" : "sent") : "failed";
    counts[status]++;
    await sb
      .from("sms_send_log")
      .update({ status, provider_detail: result.detail ?? null })
      .eq("id", row.id);
  }

  await sb.from("audit_log").insert({
    area: "users",
    entity_id: "launch-signups",
    entity_label: "Launch sign-ups",
    action: "sms",
    summary: `Launch SMS: ${counts.sent} sent, ${counts.failed} failed, ${counts.skipped} skipped${counts.dev ? `, ${counts.dev} dev mode` : ""}`,
    by_name: actor.name,
    by_id: actor.userId,
  });

  return json({ ok: true, ...counts, remaining: Math.max(0, list.pending.length - BATCH) });
}

Deno.serve(async (request) => {
  try {
    return await handle(request);
  } catch (error) {
    console.error("send-launch-sms error:", error instanceof Error ? error.message : error);
    return json({ error: "Something went wrong while sending. Check the function logs." }, 500);
  }
});
