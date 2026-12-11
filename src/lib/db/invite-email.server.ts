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
  name: string;
  email: string;
  role: string;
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
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to.email],
        reply_to: "hello@instayhomes.com",
        subject: INVITE_SUBJECT,
        html: inviteHtml(email),
        text: inviteText(email),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
