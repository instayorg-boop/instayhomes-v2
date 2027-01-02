// Browser side of checkout. The payment itself runs in the `payments` Supabase edge function
// (amount fixed server-side) and is confirmed by Lenco's webhook; this only starts it and watches.
import { getAccessToken } from "@/lib/auth";
import type { Network } from "@/lib/mobile-money";
import { paymentsFunctionUrl } from "@/lib/payment-provider";

export type PaymentView = {
  reference: string;
  status: "pending" | "succeeded" | "failed";
  plan: string;
  reason: string | null;
  phone?: string;
  email?: string;
  method?: "mobile-money" | "card";
  /** Lipila's hosted card page; only present on the response that starts a card payment. */
  redirectUrl?: string | null;
};

export type PendingPaymentAttempt = {
  reference: string;
  userId: string;
  planId: string;
  startedAt: number;
  method?: "mobile-money" | "card";
};

export type CardCustomer = {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
  zip: string;
  country: string;
};

const base = paymentsFunctionUrl;
const pendingPaymentKey = "instayhomes-pending-payment";

export function readPendingPayment(): PendingPaymentAttempt | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(pendingPaymentKey);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const attempt = value as Partial<PendingPaymentAttempt>;
    if (
      typeof attempt.reference !== "string" ||
      typeof attempt.userId !== "string" ||
      typeof attempt.planId !== "string" ||
      typeof attempt.startedAt !== "number" ||
      !Number.isFinite(attempt.startedAt)
    ) {
      return null;
    }
    const { method, ...rest } = attempt as PendingPaymentAttempt;
    return method === "card" ? { ...rest, method } : rest;
  } catch {
    return null;
  }
}

export function savePendingPayment(attempt: PendingPaymentAttempt): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.sessionStorage.setItem(pendingPaymentKey, JSON.stringify(attempt));
    return true;
  } catch {
    return false;
  }
}

export function clearPendingPayment(reference: string): void {
  if (typeof window === "undefined") return;
  try {
    if (readPendingPayment()?.reference === reference) {
      window.sessionStorage.removeItem(pendingPaymentKey);
    }
  } catch {
    // Storage may be unavailable in private browsing; there is nothing to clear then.
  }
}

async function call(url: string, init?: RequestInit): Promise<PaymentView> {
  const token = await getAccessToken();
  const res = await fetch(url, {
    ...init,
    headers: {
      "content-type": "application/json",
      apikey: import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new PaymentError(
      body.error ?? "We couldn't confirm whether the payment request started. Check your phone.",
      res.status,
      serverReason(body, res.status),
    );
  return body as PaymentView;
}

/** What the server actually said, for analytics: our own message, or the gateway's. */
function serverReason(body: unknown, status: number): string {
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const text = [record["error"], record["message"], record["msg"]].find(
    (value): value is string => typeof value === "string" && value.trim() !== "",
  );
  return `${text ?? "No message"} (HTTP ${status})`.slice(0, 300);
}

export class PaymentError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** The server's own words and HTTP status, for analytics. Not shown to students. */
    readonly detail: string = `${message} (HTTP ${status})`,
  ) {
    super(message);
  }
}

/** A short reason for analytics, from a thrown error or a failed payment's saved reason. */
export function failureDetail(error: unknown): string {
  if (error instanceof PaymentError) return error.detail;
  if (error instanceof Error) return `${error.name}: ${error.message}`.slice(0, 300);
  return String(error).slice(0, 300);
}

export const paymentStartMayHaveReachedProvider = (error: unknown) =>
  !(error instanceof PaymentError) || error.status >= 500;

export const startPayment = (
  input:
    | {
        plan: string;
        phone: string;
        /** Only when the student had to pick it, because the number didn't show it. */
        network?: Network | undefined;
        email: string;
        promo?: string | undefined;
      }
    | {
        plan: string;
        method: "card";
        customer: CardCustomer;
        email: string;
        promo?: string | undefined;
      },
) => call(base(), { method: "POST", body: JSON.stringify(input) });

/** Only hand the browser to an HTTPS checkout page. */
export const isSafeCheckoutUrl = (value: string | null | undefined): value is string => {
  if (!value) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

export const checkPayment = (reference: string) =>
  call(`${base()}?reference=${encodeURIComponent(reference)}`);

/** Prompt was refused on the phone (as opposed to a technical failure). */
export const wasDeclined = (reason: string | null) =>
  /declin|reject|cancel|insufficient|pin/i.test(reason ?? "");
