export const paymentFunctionName = (provider: string | undefined) =>
  provider === "lipila" ? "lipila-payments" : "payments";

export const paymentsFunctionUrl = () =>
  `${import.meta.env["VITE_SUPABASE_URL"] as string}/functions/v1/${paymentFunctionName(import.meta.env["VITE_PAYMENT_PROVIDER"])}`;

/** Cards are only offered through Lipila's hosted checkout; the Lenco path has no card support. */
export const cardPaymentsAvailable = (provider: string | undefined) => provider === "lipila";

/**
 * Card checkout is paused while Lipila looks into card payments that were charged but reported
 * as pending or failed. The Card option still shows, greyed out as "Coming soon". Set this back
 * to false (and CARD_PAYMENTS_PAUSED in supabase/functions/lipila-payments) to turn cards on.
 */
export const CARD_PAYMENTS_PAUSED = true;

/** Whether a student can pick Card at checkout right now. */
export const cardPaymentsOpen = (provider: string | undefined, paused = CARD_PAYMENTS_PAUSED) =>
  cardPaymentsAvailable(provider) && !paused;
