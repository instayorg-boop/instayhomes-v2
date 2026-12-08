// SERVER ONLY. Emails a team invite through Resend. Best effort: returns false (and the invite
// still stands) when the key is not set on the host or Resend refuses.
export async function sendInviteEmail(to: {
  name: string;
  email: string;
  role: string;
  origin: string;
}): Promise<boolean> {
  const key = process.env["RESEND_API_KEY"];
  if (!key) return false;
  const from = process.env["RECEIPT_FROM"] ?? "Instay Homes <hello@instayhomes.com>";
  // Sign-up page, then straight to the dashboard once the email is confirmed.
  const link = `${to.origin}/login?from=${encodeURIComponent("/admin")}`;
  const first = to.name.split(" ")[0] || "there";
  const text = `Hi ${first},\n\nYou've been invited to join the Instay Homes team as ${to.role}.\n\nCreate your account (or log in) with this email address, ${to.email}, and you'll go straight to the team dashboard:\n${link}\n\nInstay Homes, Lusaka, Zambia`;
  const html = `<div style="font-family:Inter,Arial,sans-serif;background:#f6f6f4;padding:24px"><div style="max-width:480px;margin:0 auto;background:#fff;border-radius:16px;padding:28px;color:#1a1a1a"><p style="text-align:center;font-weight:600;font-size:18px;margin:0 0 20px">Instay Homes</p><p style="margin:0 0 12px">Hi ${first.replace(/[<>&"]/g, "")},</p><p style="margin:0 0 20px">You've been invited to join the Instay Homes team as <b>${to.role}</b>. Create your account (or log in) with <b>${to.email}</b> and you'll go straight to the team dashboard.</p><p style="text-align:center;margin:0 0 20px"><a href="${link}" style="background:#16a34a;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;display:inline-block">Accept invite</a></p><p style="font-size:12px;color:#777;text-align:center;margin:0">Instay Homes, Lusaka, Zambia</p></div></div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to.email],
        reply_to: "hello@instayhomes.com",
        subject: "You're invited to the Instay Homes team",
        html,
        text,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
