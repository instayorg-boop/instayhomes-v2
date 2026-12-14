export const paymentFunctionName = (provider: string | undefined) =>
  provider === "lipila" ? "lipila-payments" : "payments";

export const paymentsFunctionUrl = () =>
  `${import.meta.env["VITE_SUPABASE_URL"] as string}/functions/v1/${paymentFunctionName(import.meta.env["VITE_PAYMENT_PROVIDER"])}`;

/** Cards are only offered through Lipila's hosted checkout; the Lenco path has no card support. */
export const cardPaymentsAvailable = (provider: string | undefined) => provider === "lipila";
