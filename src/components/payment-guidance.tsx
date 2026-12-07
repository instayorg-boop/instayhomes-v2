import { Check, Smartphone } from "lucide-react";

export function PaymentGuidance({
  pending,
  price,
  phone,
}: {
  pending: boolean;
  price: string;
  phone: string;
}) {
  const steps = [
    pending ? `Payment requested for ${phone}` : "Enter your mobile money number",
    "Check that phone for the MTN or Airtel prompt",
    `Approve ${price} using your PIN on your phone only`,
    "Wait here for confirmation, then contact the landlord",
  ];
  return (
    <section aria-label="Mobile money payment steps" className="mt-5 border-y py-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Smartphone className="size-4" /> {pending ? "Check your phone" : "How payment works"}
      </h2>
      <ol className="mt-3 space-y-3">
        {steps.map((step, index) => (
          <li
            key={index}
            className="flex items-start gap-3 text-sm"
            aria-current={pending && index === 1 ? "step" : undefined}
          >
            <span
              className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${pending && index === 1 ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
            >
              {pending && index === 0 ? <Check className="size-3.5" /> : index + 1}
            </span>
            <span className="min-w-0 pt-0.5 text-muted-foreground">{step}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Never enter your mobile money PIN on this website. No prompt yet? Keep this page open and
        use “Send prompt again”.
      </p>
    </section>
  );
}
