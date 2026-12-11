import { cors, db, json } from "../_shared/core.ts";
import { INVITE_SUBJECT, inviteHtml, inviteText } from "../_shared/invite-email.ts";

type InviteMode = "signup" | "login";
type InviteRole = "owner" | "manager" | "editor" | "support";
type Body = Record<string, unknown>;

const roleLabels: Record<InviteRole, string> = {
  owner: "Owner",
  manager: "Manager",
  editor: "Listings editor",
  support: "Support",
};

function isInviteRole(value: string): value is InviteRole {
  return value === "owner" || value === "manager" || value === "editor" || value === "support";
}

function isRecord(value: unknown): value is Body {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validOrigin(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    const exactOrigin = value.replace(/\/$/, "") === url.origin;
    const localHttp =
      url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return exactOrigin && (url.protocol === "https:" || localHttp);
  } catch {
    return false;
  }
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
  const memberId = body["memberId"];
  const mode = body["mode"] as InviteMode;
  const origin = body["origin"];
  if (
    typeof memberId !== "string" ||
    !/^[A-Za-z0-9_-]{1,100}$/.test(memberId) ||
    (mode !== "signup" && mode !== "login") ||
    !validOrigin(origin)
  ) {
    return json({ error: "The invite details are invalid." }, 400);
  }

  const sb = db();
  const { data: auth, error: authError } = await sb.auth.getUser(token);
  if (authError || !auth.user) {
    return json({ error: "Your session is invalid or has expired." }, 401);
  }

  const { data: adminRole, error: roleError } = await sb
    .from("user_roles")
    .select("role")
    .eq("user_id", auth.user.id)
    .eq("role", "admin")
    .maybeSingle();
  if (roleError) {
    console.error("send-team-invite admin lookup failed:", roleError.message);
    return json({ error: "Could not verify admin access." }, 500);
  }
  if (!adminRole) return json({ error: "Admin access is required." }, 403);

  const { data: actor, error: actorError } = await sb
    .from("team_members")
    .select("role, status")
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (actorError) {
    console.error("send-team-invite team lookup failed:", actorError.message);
    return json({ error: "Could not verify team permissions." }, 500);
  }
  if (!actor || actor.status !== "active" || actor.role !== "owner") {
    return json({ error: "You do not have permission to manage the team." }, 403);
  }

  const { data: invite, error: inviteError } = await sb
    .from("team_members")
    .select("name, email, role, status, user_id")
    .eq("id", memberId)
    .maybeSingle();
  if (inviteError) {
    console.error("send-team-invite member lookup failed:", inviteError.message);
    return json({ error: "Could not load the team invitation." }, 500);
  }
  if (
    !invite ||
    !isInviteRole(invite.role) ||
    (mode === "signup" && invite.status !== "invited") ||
    (mode === "signup" && invite.user_id !== null) ||
    (mode === "login" && (invite.status !== "active" || !invite.user_id))
  ) {
    return json({ error: "This team invitation is no longer in the expected state." }, 409);
  }

  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) {
    return json({ error: "RESEND_API_KEY is not set in Supabase Edge Function secrets." }, 503);
  }
  const from = Deno.env.get("RECEIPT_FROM") ?? "Instay Homes <hello@instayhomes.com>";
  const link = new URL("/login", origin);
  link.searchParams.set("from", "/admin");
  link.searchParams.set("mode", mode);
  const email = {
    name: invite.name,
    email: invite.email,
    role: roleLabels[invite.role],
    link: link.toString(),
    mode,
  };

  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${resendKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        from,
        to: [invite.email],
        reply_to: "hello@instayhomes.com",
        subject: INVITE_SUBJECT,
        html: inviteHtml(email),
        text: inviteText(email),
      }),
    });
  } catch (error) {
    console.error("send-team-invite Resend request failed:", error);
    return json({ error: "Could not reach the email provider. Try again." }, 502);
  }
  if (!response.ok) {
    console.error("send-team-invite Resend request rejected:", response.status);
    return json({ error: "The email provider rejected the invitation email." }, 502);
  }
  return json({ ok: true });
}

Deno.serve(handle);
