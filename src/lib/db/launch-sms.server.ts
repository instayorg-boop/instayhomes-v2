// SERVER ONLY. Calls the send-launch-sms Edge Function with the signed-in admin's session.
// Same shape as invite-email.server.ts.
import { supabaseUrl } from "@/lib/db/env.server";

export type LaunchSmsResponse = { ok: true; [key: string]: unknown } | { ok: false; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export async function callLaunchSms(
  authorization: string,
  body: Record<string, unknown>,
): Promise<LaunchSmsResponse> {
  const url = supabaseUrl();
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
    (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined);
  if (!url || !key)
    return {
      ok: false,
      error: "Supabase URL and publishable key must be configured on the server.",
    };
  if (!/^Bearer\s+\S+$/i.test(authorization))
    return { ok: false, error: "The signed-in admin session could not be forwarded." };

  let response: Response;
  try {
    response = await fetch(`${url.replace(/\/+$/, "")}/functions/v1/send-launch-sms`, {
      method: "POST",
      headers: { apikey: key, authorization, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not reach the SMS service.",
    };
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    return {
      ok: false,
      error: `The SMS service returned an unreadable response (${response.status}).`,
    };
  }
  if (!response.ok || !isRecord(result) || result["ok"] !== true) {
    return {
      ok: false,
      error:
        isRecord(result) && typeof result["error"] === "string"
          ? result["error"]
          : `The SMS service rejected the request (${response.status}).`,
    };
  }
  return result as LaunchSmsResponse;
}
