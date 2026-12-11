import { cors, db, json } from "../_shared/core.ts";

type TargetType = "listing" | "landlord";
type RequestBody = Record<string, unknown>;

const CODE_TTL_MS = 10 * 60 * 1000;
const ADMIN_EMAIL = Deno.env.get("DESTRUCTIVE_ACTIONS_EMAIL")?.trim() || "instayorg@gmail.com";
const encoder = new TextEncoder();

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function isRecord(value: unknown): value is RequestBody {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(message: string): never {
  throw new HttpError(400, message);
}

function checkQuery(error: { message: string } | null, message: string): void {
  if (!error) return;
  console.error("admin-deletion database error:", error.message);
  throw new HttpError(500, message);
}

function isTargetType(value: unknown): value is TargetType {
  return value === "listing" || value === "landlord";
}

function validId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(value);
}

function newCode(): string {
  const range = 0x1_0000_0000;
  const limit = Math.floor(range / 100_000_000) * 100_000_000;
  const value = new Uint32Array(1);
  do {
    crypto.getRandomValues(value);
  } while (value[0]! >= limit);
  return String(value[0]! % 100_000_000).padStart(8, "0");
}

async function codeHash(
  challengeId: string,
  adminUserId: string,
  targetType: TargetType,
  targetId: string,
  code: string,
): Promise<string> {
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret) throw new HttpError(500, "The deletion-code service is not configured.");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const input = [
    "instayhomes-delete-v1",
    challengeId,
    adminUserId,
    targetType,
    targetId,
    code,
  ].join("\0");
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(input));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });

async function sendCodeEmail(code: string, targetLabel: string): Promise<void> {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key)
    throw new HttpError(
      503,
      "Deletion email is not configured. Set RESEND_API_KEY in Supabase Edge Function secrets.",
    );
  const from = Deno.env.get("RECEIPT_FROM") ?? "Instay Homes <hello@instayhomes.com>";
  const safeLabel = escapeHtml(targetLabel);
  const text = `An admin requested permanent deletion of ${targetLabel}.\n\nYour confirmation code is ${code}. It expires in 10 minutes. If you did not request this, do not share the code and ignore this email.\n\nR2 media may remain publicly accessible after the database record is deleted.\n\nInstay Homes`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>Deletion confirmation</title></head>
<body style="margin:0;padding:0;background:#f7f6f5;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:20px;color:#232323;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f7f6f5">Your Instay Homes deletion confirmation code is ${code}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6f5"><tr><td align="center" style="padding:24px 12px 32px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td align="center" style="padding:0 0 20px;text-align:center"><img src="https://instayhomes.com/email/logo.png" width="155" height="36" alt="Instay Homes" style="display:block;border:0;outline:none;text-decoration:none;width:155px;height:36px;margin:0 auto"></td></tr>
<tr><td style="background:#ffffff;border:1px solid #e7e6e4;border-radius:16px;padding:32px 24px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="text-align:center">
<img src="https://instayhomes.com/email/icon-shield.png" width="48" height="48" alt="" style="display:block;border:0;outline:none;text-decoration:none;width:48px;height:48px;margin:0 auto">
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:16px auto 0"><tr><td style="background:#fff3e8;border:1px solid #f1d8bd;border-radius:6px;padding:2px 6px;font-size:12px;line-height:16px;font-weight:500;color:#8a4b12">Admin security</td></tr></table>
<h1 style="margin:12px 0 0;font-family:Poppins,Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:22px;line-height:28px;font-weight:500;letter-spacing:-0.03em;color:#232323">Confirm permanent deletion</h1>
<p style="margin:8px auto 0;max-width:400px;font-size:14px;line-height:22px;color:#4a4a4a">An admin requested permanent deletion of <strong style="color:#232323">${safeLabel}</strong>.</p>
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 0;background:#f7f6f5;border:1px solid #e7e6e4;border-radius:12px"><tr><td align="center" style="padding:20px 12px 18px">
<div style="font-size:12px;line-height:16px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:#757575">Your 8-digit confirmation code</div>
<div style="margin-top:8px;font-family:SFMono-Regular,Consolas,'Liberation Mono',monospace;font-size:32px;line-height:40px;font-weight:700;letter-spacing:8px;color:#c41e45;font-variant-numeric:tabular-nums">${code}</div>
</td></tr></table>
<p style="margin:16px 0 0;text-align:center;font-size:13px;line-height:20px;color:#757575">This code expires in 10 minutes. Never share it.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;background:#fff8ed;border:1px solid #f1d8bd;border-radius:12px"><tr><td style="padding:12px 14px;font-size:13px;line-height:20px;color:#684315">
Deleting the database record does not remove its Cloudflare R2 media. Those files may remain publicly accessible until they are removed separately.
</td></tr></table>
<p style="margin:16px 0 0;text-align:center;font-size:13px;line-height:20px;color:#4a4a4a">If you did not request this, do not share the code and contact your team owner.</p>
</td></tr>
<tr><td align="center" style="padding:20px 12px 0;text-align:center;font-size:12px;line-height:18px;color:#757575">Instay Homes &middot; Lusaka, Zambia<br><a href="https://instayhomes.com" style="color:#757575">instayhomes.com</a></td></tr>
</table></td></tr></table>
</body></html>`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from,
      to: [ADMIN_EMAIL],
      reply_to: "hello@instayhomes.com",
      subject: "Instay Homes deletion confirmation code",
      text,
      html,
    }),
  });
  if (!response.ok) {
    throw new HttpError(
      502,
      "The deletion confirmation email could not be sent. Check the email setup and try again.",
    );
  }
}

async function authorize(request: Request, targetType: TargetType) {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) throw new HttpError(401, "Sign in with an admin account to continue.");

  const sb = db();
  const { data: auth, error: authError } = await sb.auth.getUser(token);
  if (authError || !auth.user) throw new HttpError(401, "Your session is invalid or has expired.");

  const { data: adminRoles, error: roleError } = await sb
    .from("user_roles")
    .select("id")
    .eq("user_id", auth.user.id)
    .eq("role", "admin")
    .limit(1);
  checkQuery(roleError, "Could not verify admin access.");
  if (!adminRoles?.length) throw new HttpError(403, "Admin access is required.");

  const { data: member, error: memberError } = await sb
    .from("team_members")
    .select("name, role, status")
    .eq("user_id", auth.user.id)
    .maybeSingle();
  checkQuery(memberError, "Could not verify team permissions.");
  const permittedRoles = ["owner", "manager", "editor"];
  if (!member || member.status !== "active" || !permittedRoles.includes(member.role)) {
    throw new HttpError(403, `You do not have permission to delete this ${targetType}.`);
  }

  return {
    sb,
    userId: auth.user.id,
    name: member.name?.trim() || auth.user.email || "An admin",
  };
}

async function targetLabel(sb: ReturnType<typeof db>, targetType: TargetType, targetId: string) {
  if (targetType === "listing") {
    const { data, error } = await sb
      .from("listings")
      .select("title")
      .eq("id", targetId)
      .maybeSingle();
    checkQuery(error, "Could not load the listing.");
    if (!data) throw new HttpError(404, "Listing not found.");
    return { label: data.title?.trim() || "Untitled listing", photo: "" };
  }
  const { data, error } = await sb
    .from("landlords")
    .select("first_name, photo")
    .eq("id", targetId)
    .maybeSingle();
  checkQuery(error, "Could not load the landlord.");
  if (!data) throw new HttpError(404, "Landlord not found.");
  return { label: data.first_name?.trim() || "Landlord", photo: data.photo ?? "" };
}

async function requestCode(request: Request, targetType: TargetType, targetId: string) {
  const actor = await authorize(request, targetType);
  const target = await targetLabel(actor.sb, targetType, targetId);
  const label = target.label;
  const now = new Date();
  const nowIso = now.toISOString();
  const minuteAgo = new Date(now.getTime() - 60_000).toISOString();
  const hourAgo = new Date(now.getTime() - 60 * 60_000).toISOString();

  const { data: minuteRequests, error: minuteError } = await actor.sb
    .from("admin_deletion_challenges")
    .select("id")
    .eq("admin_user_id", actor.userId)
    .gte("created_at", minuteAgo);
  checkQuery(minuteError, "Could not check the deletion request limit.");
  if ((minuteRequests?.length ?? 0) >= 1) {
    throw new HttpError(429, "Wait one minute before requesting another deletion code.");
  }

  const { data: hourlyRequests, error: hourlyError } = await actor.sb
    .from("admin_deletion_challenges")
    .select("id")
    .eq("admin_user_id", actor.userId)
    .gte("created_at", hourAgo);
  checkQuery(hourlyError, "Could not check the deletion request limit.");
  if ((hourlyRequests?.length ?? 0) >= 5) {
    throw new HttpError(429, "The deletion code request limit has been reached. Try again later.");
  }

  const { error: pruneError } = await actor.sb
    .from("admin_deletion_challenges")
    .delete()
    .eq("admin_user_id", actor.userId)
    .lt("created_at", new Date(now.getTime() - 30 * 24 * 60 * 60_000).toISOString());
  checkQuery(pruneError, "Could not prepare a deletion code.");

  const { error: invalidateError } = await actor.sb
    .from("admin_deletion_challenges")
    .update({ consumed_at: nowIso })
    .eq("admin_user_id", actor.userId)
    .is("consumed_at", null)
    .gt("expires_at", nowIso);
  checkQuery(invalidateError, "Could not prepare a deletion code.");

  const id = crypto.randomUUID();
  const code = newCode();
  const expiresAt = new Date(now.getTime() + CODE_TTL_MS).toISOString();
  const hash = await codeHash(id, actor.userId, targetType, targetId, code);
  const { error: insertError } = await actor.sb.from("admin_deletion_challenges").insert({
    id,
    admin_user_id: actor.userId,
    target_type: targetType,
    target_id: targetId,
    code_hash: hash,
    expires_at: expiresAt,
  });
  checkQuery(insertError, "Could not create a deletion confirmation code.");

  try {
    await sendCodeEmail(code, label);
  } catch (error) {
    const { error: invalidateError } = await actor.sb
      .from("admin_deletion_challenges")
      .update({ consumed_at: new Date().toISOString() })
      .eq("id", id);
    if (invalidateError)
      console.error("Could not invalidate unsent deletion code:", invalidateError.message);
    throw error;
  }
  return json({ challengeId: id, expiresAt, sentTo: ADMIN_EMAIL });
}

function safeStorageKeyFromUrl(url: string, requiredPrefix: string): string | null {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  if (!supabaseUrl) throw new HttpError(500, "Supabase URL is not configured.");
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.origin !== new URL(supabaseUrl).origin || parsed.search || parsed.hash) return null;
  const storagePrefix = "/storage/v1/object/public/media/";
  if (!parsed.pathname.startsWith(storagePrefix)) return null;
  let key: string;
  try {
    key = parsed.pathname.slice(storagePrefix.length).split("/").map(decodeURIComponent).join("/");
  } catch {
    return null;
  }
  if (
    !key.startsWith(requiredPrefix) ||
    key.split("/").some((part) => part === "." || part === "..")
  ) {
    return null;
  }
  return key;
}

async function deleteLegacyListingMedia(
  sb: ReturnType<typeof db>,
  listingId: string,
): Promise<void> {
  const queue = [`listings/${listingId}`];
  const files: string[] = [];
  for (let index = 0; index < queue.length; index += 1) {
    let offset = 0;
    while (true) {
      const { data, error } = await sb.storage
        .from("media")
        .list(queue[index], { limit: 1000, offset });
      checkQuery(error, "Could not list legacy listing photos for cleanup.");
      const entries = data ?? [];
      for (const entry of entries) {
        if (!entry.name || entry.name === "." || entry.name === ".." || entry.name.includes("/")) {
          continue;
        }
        const path = `${queue[index]}/${entry.name}`;
        if (entry.id === null && entry.metadata === null) queue.push(path);
        else files.push(path);
      }
      if (entries.length < 1000) break;
      offset += entries.length;
    }
  }

  for (let index = 0; index < files.length; index += 100) {
    const { error } = await sb.storage.from("media").remove(files.slice(index, index + 100));
    checkQuery(error, "Could not remove legacy listing photos.");
  }
}

async function deleteLegacyLandlordPhoto(
  sb: ReturnType<typeof db>,
  photoUrl: string,
): Promise<void> {
  const key = safeStorageKeyFromUrl(photoUrl, "landlords/");
  if (!key) return;
  const { error } = await sb.storage.from("media").remove([key]);
  checkQuery(error, "Could not remove the legacy landlord photo.");
}

async function consumeCode(
  sb: ReturnType<typeof db>,
  input: {
    challengeId: string;
    adminUserId: string;
    targetType: TargetType;
    targetId: string;
    code: string;
  },
): Promise<void> {
  const hash = await codeHash(
    input.challengeId,
    input.adminUserId,
    input.targetType,
    input.targetId,
    input.code,
  );
  const { data, error } = await sb.rpc("consume_admin_deletion_code", {
    p_challenge_id: input.challengeId,
    p_admin_user_id: input.adminUserId,
    p_target_type: input.targetType,
    p_target_id: input.targetId,
    p_code_hash: hash,
  });
  checkQuery(error, "Could not verify the deletion code.");
  if (!data)
    throw new HttpError(
      400,
      "The code is incorrect, expired, already used, or belongs to a different item.",
    );
}

async function deleteTarget(
  request: Request,
  targetType: TargetType,
  targetId: string,
  body: RequestBody,
) {
  if (typeof body.challengeId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.challengeId)) {
    invalid("A valid deletion challenge is required.");
  }
  if (typeof body.code !== "string" || !/^\d{8}$/.test(body.code)) {
    invalid("Enter the 8-digit email code.");
  }
  if (body.confirmation !== "DELETE") invalid('Type "DELETE" exactly to confirm.');

  const actor = await authorize(request, targetType);
  const target = await targetLabel(actor.sb, targetType, targetId);
  const label = target.label;
  if (targetType === "landlord") {
    const { data: linkedListing, error } = await actor.sb
      .from("listings")
      .select("id")
      .eq("landlord_id", targetId)
      .limit(1)
      .maybeSingle();
    checkQuery(error, "Could not verify whether the landlord has listings.");
    if (linkedListing) {
      throw new HttpError(
        409,
        "This landlord still has linked listings. Unlink or delete them first.",
      );
    }
  }

  await consumeCode(actor.sb, {
    challengeId: body.challengeId,
    adminUserId: actor.userId,
    targetType,
    targetId,
    code: body.code,
  });

  if (targetType === "listing") {
    await deleteLegacyListingMedia(actor.sb, targetId);
    const { error } = await actor.sb.from("listings").delete().eq("id", targetId);
    checkQuery(error, "Could not delete the listing.");
  } else {
    if (target.photo) {
      const { data: sharedPhoto, error: sharedPhotoError } = await actor.sb
        .from("landlords")
        .select("id")
        .eq("photo", target.photo)
        .neq("id", targetId)
        .limit(1)
        .maybeSingle();
      checkQuery(sharedPhotoError, "Could not verify whether the landlord photo is shared.");
      if (!sharedPhoto) {
        await deleteLegacyLandlordPhoto(actor.sb, target.photo);
      }
    }
    const { error } = await actor.sb.from("landlords").delete().eq("id", targetId);
    if (error?.code === "23503") {
      throw new HttpError(
        409,
        "This landlord now has linked listings. Unlink or delete them first.",
      );
    }
    checkQuery(error, "Could not delete the landlord.");
  }

  const { error: auditError } = await actor.sb.from("audit_log").insert({
    area: targetType === "listing" ? "listings" : "landlords",
    entity_id: targetId,
    entity_label: label,
    action: "delete",
    summary: "Permanently deleted with email confirmation",
    by_name: actor.name,
    by_id: actor.userId,
  });
  if (auditError) {
    console.error("admin-deletion audit error:", auditError.message);
    throw new HttpError(500, "The item was deleted, but its audit entry could not be saved.");
  }
  return json({ deleted: true });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid deletion request." }, 400);
  }
  if (!isRecord(body) || !isTargetType(body.targetType) || !validId(body.targetId)) {
    return json({ error: "Invalid deletion request." }, 400);
  }

  try {
    if (body.action === "request-code") {
      return await requestCode(request, body.targetType, body.targetId);
    }
    if (body.action === "delete") {
      return await deleteTarget(request, body.targetType, body.targetId, body);
    }
    return json({ error: "Unknown deletion action." }, 400);
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status);
    console.error(
      "admin-deletion failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return json(
      { error: "The deletion request could not be completed. Try again or contact support." },
      500,
    );
  }
});
