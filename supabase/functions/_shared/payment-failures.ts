// Saves why a payment attempt failed, so a failure that happens before (or instead of) a normal
// payments row is never lost. Best effort: logging must never change what the student sees.

/** The few Supabase client calls used here (kept local so browser tests can import this file). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (table: string) => any };

export type FailureStage =
  "auth" | "request" | "validation" | "promo" | "database" | "provider" | "unexpected";

export type FailureContext = {
  userId?: string | null;
  claimedUserId?: string | null;
  email?: string | null;
  plan?: string | null;
  method?: string | null;
  phoneEntered?: string | null;
  amount?: number | null;
  promoCode?: string | null;
  reference?: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clip = (value: unknown, max: number) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;

/**
 * The user id an access token says it belongs to, WITHOUT checking its signature or expiry.
 * Only used to tell the team whose sign-in had expired; never for access.
 */
export function unverifiedUserId(token: string): string | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const padded = part
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(part.length / 4) * 4, "=");
    const claims: unknown = JSON.parse(atob(padded));
    const sub =
      typeof claims === "object" && claims !== null ? (claims as { sub?: unknown }).sub : null;
    return typeof sub === "string" && UUID.test(sub) ? sub : null;
  } catch {
    return null;
  }
}

/** A readable reason from a provider's error response, with its HTTP status. */
export function providerReason(status: number, body: unknown): string {
  const record =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  const parts: string[] = [];
  for (const key of ["message", "title", "detail", "error", "code"]) {
    const value = record?.[key];
    if (typeof value === "string" && value.trim() && !parts.includes(value.trim())) {
      parts.push(value.trim());
    }
  }
  const errors = record?.["errors"];
  if (errors && typeof errors === "object") {
    const flat = Object.entries(errors as Record<string, unknown>)
      .slice(0, 5)
      .map(([field, value]) => {
        const first = Array.isArray(value) ? value[0] : value;
        return typeof first === "string" ? `${field}: ${first}` : field;
      });
    if (flat.length) parts.push(flat.join("; "));
  }
  const text = parts.join(" | ");
  return `${text || "No message from the provider"} (HTTP ${status})`.slice(0, 500);
}

export const errorText = (error: unknown) => {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null) {
    const { message, code, details } = error as Record<string, unknown>;
    const parts = [message, code, details].filter((p) => typeof p === "string" && p);
    if (parts.length) return parts.join(" | ");
  }
  return String(error);
};

/**
 * Saves one failed attempt. Never throws. Skips saving when the same person (or, for attempts
 * with no signed-in person, everyone together) has already logged a lot very recently, so a
 * stuck button or a bad actor can't fill the table.
 */
export async function recordPaymentFailure(
  sb: Db,
  stage: FailureStage,
  reason: string,
  httpStatus: number | null,
  ctx: FailureContext,
): Promise<void> {
  try {
    const since = new Date(Date.now() - (ctx.userId ? 10 : 60) * 60_000).toISOString();
    let recent = sb
      .from("payment_failures")
      .select("id", { count: "exact", head: true })
      .gte("created_at", since);
    recent = ctx.userId ? recent.eq("user_id", ctx.userId) : recent.is("user_id", null);
    const { count } = await recent;
    if ((count ?? 0) >= (ctx.userId ? 30 : 200)) return;

    const amount = Number(ctx.amount);
    const { error } = await sb.from("payment_failures").insert({
      user_id: ctx.userId ?? null,
      claimed_user_id: ctx.userId ? null : (ctx.claimedUserId ?? null),
      email: clip(ctx.email, 320),
      plan: clip(ctx.plan, 40),
      method: clip(ctx.method, 40),
      phone_entered: clip(ctx.phoneEntered, 32),
      amount: Number.isFinite(amount) && amount > 0 ? amount : null,
      promo_code: clip(ctx.promoCode, 60),
      reference: clip(ctx.reference, 80),
      stage,
      reason: clip(reason, 500) ?? "No reason given",
      http_status: httpStatus,
    });
    if (error) console.error("Could not save payment failure", { stage, error: error.message });
  } catch (error) {
    console.error("Could not save payment failure", { stage, error: errorText(error) });
  }
}
