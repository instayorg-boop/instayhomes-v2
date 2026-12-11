// SERVER ONLY. Calls the authenticated Supabase Edge Function that sends team invitation email.
import { supabaseUrl } from "@/lib/db/env.server";

type InviteEmailResult = { ok: true } | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function sendInviteEmail(to: {
  memberId: string;
  origin: string;
  mode: "signup" | "login";
  authorization: string;
}): Promise<InviteEmailResult> {
  const url = supabaseUrl();
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
    (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined);
  if (!url || !key) {
    return {
      ok: false,
      error: "Supabase URL and publishable key must be configured on the server.",
    };
  }
  if (!/^Bearer\s+\S+$/i.test(to.authorization)) {
    return {
      ok: false,
      error: "The signed-in admin session could not be forwarded to the invite service.",
    };
  }

  let response: Response;
  try {
    response = await fetch(`${url.replace(/\/+$/, "")}/functions/v1/send-team-invite`, {
      method: "POST",
      headers: {
        apikey: key,
        authorization: to.authorization,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        memberId: to.memberId,
        origin: to.origin,
        mode: to.mode,
      }),
    });
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not reach the invite email service.",
    };
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    return {
      ok: false,
      error: `The invite email service returned an unreadable response (${response.status}).`,
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      error:
        isRecord(result) && typeof result["error"] === "string"
          ? result["error"]
          : `The invite email service rejected the request (${response.status}).`,
    };
  }
  if (!isRecord(result) || result["ok"] !== true) {
    return { ok: false, error: "The invite email service did not confirm sending the email." };
  }
  return { ok: true };
}
