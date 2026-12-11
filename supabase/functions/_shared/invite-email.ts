// Team invite email in the same look as the receipt and the sign-up code email: warm grey page,
// logo, white card, green status pill, brand red button, help row and business footer.
// No imports on purpose, so the `send-team-invite` edge function and the app server
// (src/lib/db/invite-email.server.ts) render the exact same email.

export type InviteEmail = {
  /** Invitee's full name; only the first name is shown. */
  name: string;
  email: string;
  /** Role as people read it, e.g. "Listings editor". */
  role: string;
  /** Where the button goes: /login?from=/admin&mode=signup|login */
  link: string;
  mode: "signup" | "login";
};

export const INVITE_SUBJECT = "You're invited to the Instay Homes team";

const BIZ = {
  name: "Instay Homes Limited",
  reg: "PACRA company no. 120261049684",
  address: "Kabanana 20/81, Kabanana, Lusaka, Zambia",
  phone: "+260 779 722 215",
  email: "hello@instayhomes.com",
  hours: "Monday to Saturday, 8am to 8pm",
};

const FONT =
  "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const HEADING_FONT = `Poppins,${FONT}`;
const IMG = "display:block;border:0;outline:none;text-decoration:none";

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!,
  );

function copy(i: InviteEmail) {
  const first = i.name.trim().split(/\s+/)[0] || "there";
  const signup = i.mode === "signup";
  return {
    first,
    action: signup ? "Create your account" : "Log in",
    instructions: signup
      ? `Create your account with this email address, ${i.email}, and verify it to activate your team access.`
      : `Log in with this email address, ${i.email}, to open your team dashboard.`,
    steps: signup
      ? [
          `Create your account with ${i.email}.`,
          "Enter the 6-digit code we email you to verify it.",
          "Your team dashboard opens with your access ready.",
        ]
      : [`Log in with ${i.email}.`, "Your team dashboard opens with your access ready."],
  };
}

export function inviteText(i: InviteEmail) {
  const c = copy(i);
  return `Hi ${c.first},

You've been invited to join the Instay Homes team as ${i.role}.

${c.instructions}

${c.action}: ${i.link}

How to join
${c.steps.map((s, n) => `${n + 1}. ${s}`).join("\n")}

Weren't expecting this? You can ignore this email. Nothing happens until you ${i.mode === "signup" ? "create an account" : "log in"}.

Questions? Reply to this email, or call or WhatsApp us on ${BIZ.phone}, ${BIZ.hours}.

${BIZ.name} · ${BIZ.reg}
${BIZ.address}
${BIZ.email} · instayhomes.com

You are receiving this because an Instay Homes team owner invited ${i.email} to the team.
`;
}

export function inviteHtml(i: InviteEmail) {
  const c = copy(i);
  const link = esc(i.link);
  const step = (text: string, n: number) => `<tr>
      <td valign="top" width="24" style="padding:${n ? "10px" : "0"} 0 0"><div style="width:20px;height:20px;border-radius:999px;background:#ffffff;border:1px solid #e7e6e4;font-size:12px;line-height:20px;font-weight:600;text-align:center;color:#232323">${n + 1}</div></td>
      <td style="padding:${n ? "10px" : "0"} 0 0 8px;font-size:13px;line-height:20px;color:#4a4a4a">${esc(text)}</td>
    </tr>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<title>${esc(INVITE_SUBJECT)}</title>
<style>
  @media (max-width:520px){
    .card{padding:24px 16px !important}
    .fact{display:block !important;width:100% !important;padding:12px 0 0 !important}
  }
</style></head>
<body style="margin:0;padding:0;background:#f7f6f5;font-family:${FONT};font-size:14px;line-height:20px;color:#232323;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f7f6f5">You've been invited to join the Instay Homes team as ${esc(i.role)}.&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6f5"><tr><td align="center" style="padding:24px 12px 32px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">

<tr><td align="center" style="padding:0 0 20px;text-align:center"><img src="https://instayhomes.com/email/logo.png" width="155" height="36" alt="Instay Homes" style="${IMG};width:155px;height:36px;margin:0 auto"></td></tr>

<tr><td class="card" style="background:#ffffff;border:1px solid #e7e6e4;border-radius:16px;padding:32px 24px 24px">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="text-align:center">
    <img src="https://instayhomes.com/email/icon-verified.png" width="48" height="48" alt="" style="${IMG};width:48px;height:48px;margin:0 auto">
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:16px auto 0"><tr><td style="background:#eef7f1;border:1px solid #cfe6d8;border-radius:6px;padding:2px 6px;font-size:12px;line-height:16px;font-weight:500;color:#1f6b44">Team invitation</td></tr></table>
    <h1 style="margin:12px 0 0;font-family:${HEADING_FONT};font-size:22px;line-height:28px;font-weight:500;letter-spacing:-0.03em;color:#232323">You&#39;re invited, ${esc(c.first)}</h1>
    <p style="margin:8px auto 0;max-width:380px;font-size:14px;line-height:22px;color:#4a4a4a">You&#39;ve been invited to join the Instay Homes team as <span style="font-weight:600;color:#232323;white-space:nowrap">${esc(i.role)}</span>. ${esc(c.instructions)}</p>
  </td></tr></table>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 0"><tr><td align="center" height="44" style="height:44px;border-radius:999px;background:#c41e45">
    <a href="${link}" style="display:block;line-height:44px;text-align:center;font-family:${FONT};font-size:15px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:999px">${c.action}</a>
  </td></tr></table>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 0;border-top:1px solid #e7e6e4"><tr>
    <td class="fact" valign="top" width="50%" style="padding:16px 12px 0 0"><div style="font-size:12px;line-height:16px;font-weight:500;color:#757575">Your role</div><div style="margin-top:4px;font-size:14px;line-height:20px;font-weight:500;color:#232323">${esc(i.role)}</div></td><td class="fact" valign="top" width="50%" style="padding:16px 0 0 0"><div style="font-size:12px;line-height:16px;font-weight:500;color:#757575">${i.mode === "signup" ? "Sign up with" : "Log in with"}</div><div style="margin-top:4px;font-size:14px;line-height:20px;font-weight:500;color:#232323;word-break:break-all">${esc(i.email)}</div></td>
  </tr></table>

  <div style="margin:24px 0 8px;font-size:14px;line-height:20px;font-weight:600;letter-spacing:-0.006em;color:#232323">How to join</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f3f1;border:1px solid #e7e6e4;border-radius:12px"><tr><td style="padding:14px 14px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    ${c.steps.map(step).join("\n    ")}
    </table>
  </td></tr></table>

  <p style="margin:16px 0 0;font-size:12px;line-height:18px;color:#757575">Button not working? Open this link: <a href="${link}" style="color:#232323;text-decoration:underline;word-break:break-all">${link}</a></p>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;background:#eef7f1;border:1px solid #cfe6d8;border-radius:12px"><tr>
    <td valign="top" width="16" style="padding:14px 0 12px 12px"><img src="https://instayhomes.com/email/icon-shield.png" width="16" height="16" alt="" style="${IMG};width:16px;height:16px"></td>
    <td style="padding:12px 12px 12px 8px;font-size:13px;line-height:20px;color:#4a4a4a"><span style="font-weight:600;color:#1f6b44">Weren&#39;t expecting this?</span> You can ignore this email. Nothing happens until you ${i.mode === "signup" ? "create an account" : "log in"}.</td>
  </tr></table>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;border-top:1px solid #e7e6e4"><tr>
    <td valign="top" width="16" style="padding:18px 8px 0 0"><img src="https://instayhomes.com/email/icon-whatsapp.png" width="16" height="16" alt="" style="${IMG};width:16px;height:16px"></td>
    <td style="padding:16px 0 0;font-size:13px;line-height:20px;color:#757575">Questions? Reply to this email, or call or WhatsApp us on <span style="font-weight:500;color:#232323;white-space:nowrap;font-variant-numeric:tabular-nums">${BIZ.phone}</span>, ${BIZ.hours}.</td>
  </tr></table>
</td></tr>

<tr><td align="center" style="padding:20px 12px 0;text-align:center;font-size:12px;line-height:18px;color:#757575">
${BIZ.name} &middot; ${BIZ.reg}<br>${BIZ.address}<br>
<a href="mailto:${BIZ.email}" style="color:#757575">${BIZ.email}</a> &middot; <a href="https://instayhomes.com" style="color:#757575">instayhomes.com</a><br><br>
You are receiving this because an Instay Homes team owner invited ${esc(i.email)} to the team.
</td></tr>

</table></td></tr></table></body></html>`;
}
