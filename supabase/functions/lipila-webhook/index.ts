import { json } from "../_shared/core.ts";
import { settleLipila } from "../_shared/lipila.ts";

const encoder = new TextEncoder();

function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index++) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function base64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function verifyWebhook(rawBody: string, headers: Headers) {
  const secret = Deno.env.get("LIPILA_WEBHOOK_SECRET");
  const id = headers.get("webhook-id");
  const timestamp = headers.get("webhook-timestamp");
  const signatures = headers.get("webhook-signature");
  if (!secret || !id || !timestamp || !signatures) return false;

  const timestampSeconds = Number(timestamp);
  if (
    !Number.isSafeInteger(timestampSeconds) ||
    Math.abs(Date.now() - timestampSeconds * 1000) > 5 * 60_000
  ) {
    return false;
  }

  try {
    const encodedKey = secret.startsWith("whsec_") ? secret.slice(6) : secret;
    const keyBytes = Uint8Array.from(atob(encodedKey), (character) => character.charCodeAt(0));
    if (keyBytes.length !== 32) return false;
    const key = await crypto.subtle.importKey(
      "raw",
      keyBytes,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const signedContent = `${id}.${timestamp}.${rawBody}`;
    const digest = new Uint8Array(
      await crypto.subtle.sign("HMAC", key, encoder.encode(signedContent)),
    );
    const expected = `v1,${base64(digest)}`;
    return signatures.split(" ").some((signature) => constantTimeEqual(signature.trim(), expected));
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    console.warn("Lipila webhook rejected", { reason: "method_not_allowed", method: req.method });
    return json({ error: "Method not allowed" }, 405);
  }
  const rawBody = await req.text();
  if (!(await verifyWebhook(rawBody, req.headers))) {
    console.warn("Lipila webhook rejected", {
      reason: "invalid_signature",
      hasWebhookId: req.headers.has("webhook-id"),
      hasWebhookTimestamp: req.headers.has("webhook-timestamp"),
      hasWebhookSignature: req.headers.has("webhook-signature"),
    });
    return json({ error: "Invalid webhook signature." }, 401);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    console.warn("Lipila webhook rejected", { reason: "invalid_json" });
    return json({ error: "Invalid webhook body." }, 400);
  }
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    console.warn("Lipila webhook rejected", { reason: "invalid_payload_shape" });
    return json({ error: "Invalid webhook body." }, 400);
  }

  const body = payload as Record<string, unknown>;
  const data =
    typeof body.data === "object" && body.data !== null && !Array.isArray(body.data)
      ? (body.data as Record<string, unknown>)
      : body;
  const reference =
    typeof data.referenceId === "string"
      ? data.referenceId
      : typeof body.referenceId === "string"
        ? body.referenceId
        : "";
  if (!reference) {
    console.warn("Lipila webhook rejected", { reason: "missing_reference" });
    return json({ error: "Missing payment reference." }, 400);
  }

  const providerStatus = typeof data.status === "string" ? data.status.toLowerCase() : "unknown";
  console.info("Lipila webhook accepted", { reference, providerStatus });

  try {
    const payment = await settleLipila(reference, body);
    if (!payment) {
      console.error("Lipila webhook payment not found", { reference });
      return json({ error: "Payment not found." }, 404);
    }
    console.info("Lipila webhook processed", { reference, paymentStatus: payment.status });
    return json({ ok: true });
  } catch (error) {
    console.error("Lipila webhook processing failed", {
      reference,
      error: error instanceof Error ? error.message : String(error),
    });
    return json({ error: "Could not verify payment status; retry the webhook." }, 500);
  }
});
