// SERVER ONLY. Emails a team invite through Resend. Best effort: returns false (and the invite
// still stands) when the key is not set on the host or Resend refuses.
// The email itself lives in supabase/functions/_shared/invite-email.ts so this and the
// `send-team-invite` edge function send the same design.
import {
  INVITE_SUBJECT,
  inviteHtml,
  inviteText,
} from "../../../supabase/functions/_shared/invite-email.ts";

export async function sendInviteEmail(to: {
  memberId: string;
  origin: string;
  mode: "signup" | "login";
}): Promise<boolean> {
  const key = process.env["RESEND_API_KEY"];
  if (!key) return false;
  const from = process.env["RECEIPT_FROM"] ?? "Instay Homes <hello@instayhomes.com>";
  const link = new URL("/login", to.origin);
  link.searchParams.set("from", "/admin");
  link.searchParams.set("mode", to.mode);
  const email = { ...to, link: link.toString() };
  try {
    response = await fetch(`${url.replace(/\/+$/, "")}/functions/v1/send-team-invite`, {
      method: "POST",
      headers: {
        apikey: key,
        authorization: to.authorization,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to.email],
        reply_to: "hello@instayhomes.com",
        subject: INVITE_SUBJECT,
        html: inviteHtml(email),
        text: inviteText(email),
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
