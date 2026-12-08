import { Check, Smartphone } from "@/components/icons";

/** Shown while the payment prompt is waiting on their phone. */
export function PaymentGuidance({ price, phone }: { price: string; phone: string }) {
  const steps = [
    `Payment requested for ${phone}`,
    "Check that phone for the mobile money prompt",
    `Approve ${price} using your PIN on your phone only`,
  ];
  return (
    <section
      aria-label="Mobile money payment steps"
      className="mt-4 rounded-2xl border bg-card p-4 animate-in fade-in duration-200"
    >
      <h2 className="type-subtitle flex items-center gap-2">
        <Smartphone className="size-4" /> Check your phone
      </h2>
      <ol className="mt-3 space-y-3">
        {steps.map((step, index) => (
          <li
            key={index}
            className="flex items-start gap-3 text-sm"
            aria-current={index === 1 ? "step" : undefined}
          >
            <span
              className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-medium tabular-nums ${index === 1 ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
            >
              {index === 0 ? <Check className="size-3.5" /> : index + 1}
            </span>
            <span className="min-w-0 pt-0.5 text-muted-foreground">{step}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        We will never call or WhatsApp you asking to reverse a payment.
      </p>
    </section>
  );
}
