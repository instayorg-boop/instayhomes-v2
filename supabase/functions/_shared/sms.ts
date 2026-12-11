// Shared SMS sender: Africa's Talking. Ported from the property management app
// (supabase/functions/_shared/sms.ts), same provider, same HTTP shape and the same secrets.
//
// Secrets (Supabase Edge Function secrets, never in the repo):
//   AT_API_KEY    Africa's Talking API key.
//   AT_USERNAME   Africa's Talking app username. "sandbox" (the default) uses the sandbox API,
//                 where nothing reaches a real phone.
//   AT_SENDER_ID  Optional alphanumeric sender ID (e.g. "InstayHomes"). Must be approved on Africa's
//                 Talking first: an unapproved 'from' gets the message rejected, so it is left out
//                 entirely when unset.
//   SMS_DEV_MODE  "true" logs every send without calling Africa's Talking.

import { toE164Zambia } from "./phone.ts";

export type SendSmsResult =
  | { ok: true; dev?: boolean; detail?: string }
  | { ok: false; reason: "provider_rejected" | "network_error" | "not_configured"; detail: string };

export type SmsConfig = {
  devMode: boolean;
  configured: boolean;
  sandbox: boolean;
  senderId: boolean;
};

export function smsConfig(): SmsConfig {
  const username = Deno.env.get("AT_USERNAME") || "sandbox";
  return {
    devMode: Deno.env.get("SMS_DEV_MODE") === "true",
    configured: Boolean(Deno.env.get("AT_API_KEY")),
    sandbox: username === "sandbox",
    senderId: Boolean(Deno.env.get("AT_SENDER_ID")),
  };
}

export async function sendSms(phone: string, message: string): Promise<SendSmsResult> {
  const atApiKey = Deno.env.get("AT_API_KEY");
  const atUsername = Deno.env.get("AT_USERNAME") || "sandbox";
  const atSenderId = Deno.env.get("AT_SENDER_ID");

  if (Deno.env.get("SMS_DEV_MODE") === "true") {
    console.log(`[sms:dev] to=${phone} message=${JSON.stringify(message)}`);
    return { ok: true, dev: true };
  }

  // Unlike the property management app, a missing key is an error here, not a silent dev-mode
  // send: a bulk send that quietly sends nothing would read as done. Use SMS_DEV_MODE to dry-run.
  if (!atApiKey) {
    return { ok: false, reason: "not_configured", detail: "AT_API_KEY is not set" };
  }

  const endpoint =
    atUsername === "sandbox"
      ? "https://api.sandbox.africastalking.com/version1/messaging"
      : "https://api.africastalking.com/version1/messaging";

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        apiKey: atApiKey,
        "Content-Type": "application/x-www-form-urlencoded",
        accept: "application/json",
      },
      body: new URLSearchParams({
        username: atUsername,
        to: toE164Zambia(phone),
        message,
        ...(atSenderId ? { from: atSenderId } : {}),
      }),
    });
  } catch (err) {
    return { ok: false, reason: "network_error", detail: String(err) };
  }

  const responseText = await response.text();
  let recipientStatus: string | undefined;
  try {
    recipientStatus = JSON.parse(responseText)?.SMSMessageData?.Recipients?.[0]?.status;
  } catch {
    // non-JSON body: leave recipientStatus undefined, handled below
  }

  // Africa's Talking can return HTTP 200/201 even when the send failed: the real outcome is in
  // SMSMessageData.Recipients[0].status ("Success" vs "InvalidPhoneNumber", "InsufficientBalance"…).
  if (!response.ok || (recipientStatus && recipientStatus !== "Success")) {
    return { ok: false, reason: "provider_rejected", detail: responseText.slice(0, 500) };
  }

  return { ok: true, detail: responseText.slice(0, 500) };
}
