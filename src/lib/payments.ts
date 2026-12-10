// Browser side of checkout. The payment itself runs in the `payments` Supabase edge function
// (amount fixed server-side) and is confirmed by Lenco's webhook; this only starts it and watches.
import { getAccessToken } from "@/lib/auth";
import { paymentsFunctionUrl } from "@/lib/payment-provider";

export type PaymentView = {
  reference: string;
  status: "pending" | "succeeded" | "failed";
  plan: string;
  reason: string | null;
};

const base = paymentsFunctionUrl;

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
    throw new PaymentError(body.error ?? "Something went wrong. Nothing was charged.", res.status);
  return body as PaymentView;
}

export class PaymentError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export const startPayment = (input: {
  plan: string;
  phone: string;
  email: string;
  promo?: string | undefined;
}) => call(base(), { method: "POST", body: JSON.stringify(input) });

export const checkPayment = (reference: string) =>
  call(`${base()}?reference=${encodeURIComponent(reference)}`);

/** Prompt was refused on the phone (as opposed to a technical failure). */
export const wasDeclined = (reason: string | null) =>
  /declin|reject|cancel|insufficient|pin/i.test(reason ?? "");
