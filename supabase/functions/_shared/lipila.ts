import { db, sendReceipt } from "./core.ts";

type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function safeErrorValue(value: unknown): unknown {
  if (typeof value === "string") return value.slice(0, 300);
  if (!isRecord(value)) return null;

  const safe: Record<string, string> = {};
  for (const key of ["field", "code", "message", "property"]) {
    const item = value[key];
    if (typeof item === "string") safe[key] = item.slice(0, 300);
  }
  return Object.keys(safe).length ? safe : null;
}

function statusErrorDetails(body: unknown) {
  if (!isRecord(body)) return {};

  const details: Record<string, unknown> = {};
  if (typeof body.message === "string") details.message = body.message.slice(0, 300);
  if (typeof body.code === "string") details.code = body.code.slice(0, 100);
  if (isRecord(body.errors)) {
    details.validationErrors = Object.entries(body.errors)
      .slice(0, 10)
      .map(([field, value]) => ({
        field: field.slice(0, 100),
        messages: (Array.isArray(value) ? value : [value])
          .slice(0, 5)
          .map(safeErrorValue)
          .filter((message) => message !== null),
      }));
  } else if (Array.isArray(body.errors)) {
    details.validationErrors = body.errors
      .slice(0, 10)
      .map(safeErrorValue)
      .filter((message) => message !== null);
  }
  return details;
}

function lipilaBaseUrl() {
  const environment = Deno.env.get("LIPILA_ENVIRONMENT");
  if (environment === "sandbox") return "https://api.lipila.dev/api/v1";
  if (environment === "production") return "https://blz.lipila.io/api/v1";
  throw new Error("LIPILA_ENVIRONMENT must be set to sandbox or production");
}

export async function lipilaRequest(path: string, init: RequestInit = {}) {
  const apiKey = Deno.env.get("LIPILA_API_KEY");
  if (!apiKey) throw new Error("LIPILA_API_KEY is not set");

  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  // Lipila parses a JSON body whenever this header is present, so a body-less GET (the status
  // check) fails with "The input does not contain any JSON tokens" if it is sent.
  if (init.body != null) headers.set("content-type", "application/json");
  headers.set("x-api-key", apiKey);

  const response = await fetch(`${lipilaBaseUrl()}${path}`, { ...init, headers });
  const body: unknown = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, body };
}

export async function settleLipila(reference: string, verifiedEvent?: unknown) {
  const sb = db();
  let { data: payment, error } = await sb
    .from("payments")
    .select("*")
    .eq("reference", reference)
    .maybeSingle();
  if (error) throw error;
  if (!payment) {
    const result = await sb
      .from("payments")
      .select("*")
      .eq("provider_reference", reference)
      .like("reference", "LP-%")
      .maybeSingle();
    payment = result.data;
    error = result.error;
  }
  if (error) throw error;
  if (!payment) return null;
  if (!payment.reference.startsWith("LP-")) return null;
  if (payment.status !== "pending") return payment;

  const result =
    verifiedEvent === undefined
      ? await lipilaRequest(
          `/collections/check-status?referenceId=${encodeURIComponent(payment.reference)}`,
          { method: "GET" },
        )
      : { ok: true, status: 200, body: verifiedEvent };
  const body = isRecord(result.body) ? result.body : null;
  const transaction = body && isRecord(body.data) ? body.data : body;

  if (result.status === 404) {
    console.info("Lipila has no record of this payment yet", { reference: payment.reference });
    return payment;
  }
  if (!result.ok || !transaction) {
    const details = statusErrorDetails(body);
    console.error("Lipila status lookup failed", {
      reference: payment.reference,
      httpStatus: result.status,
      ...details,
    });
    const message = typeof details.message === "string" ? `: ${details.message}` : "";
    throw new Error(`Lipila status check failed with HTTP ${result.status}${message}`);
  }

  if (
    verifiedEvent === undefined &&
    typeof transaction.referenceId === "string" &&
    transaction.referenceId !== payment.reference
  ) {
    throw new Error("Lipila returned a different reference ID for this payment");
  }

  const status = typeof transaction.status === "string" ? transaction.status.toLowerCase() : "";
  if (status !== "successful" && status !== "failed") {
    console.info("Lipila payment not final at provider", {
      reference: payment.reference,
      source: verifiedEvent === undefined ? "status_api" : "webhook",
      providerStatus: status || "unknown",
    });
  }
  if (status === "successful") {
    if (
      Number(transaction.amount) !== Number(payment.amount) ||
      transaction.currency !== payment.currency
    ) {
      console.error("Lipila amount mismatch; access was not granted", {
        reference,
        amount: transaction.amount,
        currency: transaction.currency,
      });
    } else {
      const { data: granted, error: confirmError } = await sb.rpc("confirm_payment", {
        p_reference: payment.reference,
        p_provider_reference: null,
      });
      if (confirmError) throw confirmError;
      console.info("Lipila payment confirmation processed", {
        reference: payment.reference,
        source: verifiedEvent === undefined ? "status_api" : "webhook",
        accessGranted: Boolean(granted),
      });
      if (granted) {
        const receiptTask = sendReceipt(payment.reference).catch((receiptError) =>
          console.error("receipt failed", receiptError),
        );
        // @ts-expect-error EdgeRuntime exists on Supabase edge functions
        if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(receiptTask);
        else await receiptTask;
      }
    }
  } else if (status === "failed") {
    const { error: failError } = await sb.rpc("fail_payment", {
      p_reference: payment.reference,
      p_reason:
        typeof transaction.message === "string"
          ? transaction.message
          : "The payment was declined or not approved.",
    });
    if (failError) throw failError;
    console.info("Lipila payment marked failed", {
      reference: payment.reference,
      source: verifiedEvent === undefined ? "status_api" : "webhook",
    });
  }

  const { data: updated, error: readError } = await sb
    .from("payments")
    .select("*")
    .eq("reference", payment.reference)
    .single();
  if (readError) throw readError;
  return updated;
}

export function isRecordValue(value: unknown): value is JsonRecord {
  return isRecord(value);
}
