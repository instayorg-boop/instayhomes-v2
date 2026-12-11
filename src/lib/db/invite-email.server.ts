// SERVER ONLY. Emails a team invite through Resend. Best effort: returns false (and the invite
// still stands) when the key is not set on the host or Resend refuses.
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
  const first = to.name.split(" ")[0] || "there";
  const signup = to.mode === "signup";
  const action = signup ? "Create your account" : "Log in";
  const escapeHtml = (value: string) =>
    value.replace(
      /[&<>"']/g,
      (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!,
    );
  const instructions = signup
    ? `Create your account with this email address, ${to.email}, and verify it to activate your team access.`
    : `Log in with this email address, ${to.email}, to open your team dashboard.`;
  const text = `Hi ${first},\n\nYou've been invited to join the Instay Homes team as ${to.role}.\n\n${instructions}\n\n${link}\n\nInstay Homes, Lusaka, Zambia`;
  const html = `<div style="font-family:Inter,Arial,sans-serif;background:#f6f6f4;padding:24px"><div style="max-width:480px;margin:0 auto;background:#fff;border-radius:16px;padding:28px;color:#1a1a1a"><p style="text-align:center;font-weight:600;font-size:18px;margin:0 0 20px">Instay Homes</p><p style="margin:0 0 12px">Hi ${escapeHtml(first)},</p><p style="margin:0 0 20px">You've been invited to join the Instay Homes team as <b>${escapeHtml(to.role)}</b>. ${escapeHtml(instructions)}</p><p style="text-align:center;margin:0 0 20px"><a href="${escapeHtml(link.toString())}" style="background:#16a34a;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;display:inline-block">${action}</a></p><p style="font-size:12px;color:#777;text-align:center;margin:0">Instay Homes, Lusaka, Zambia</p></div></div>`;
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
