// A Money-back Promise request and where it's up to: received → checking → refund or credit.
import { Check, X } from "lucide-react";
import { whatsappLink } from "@/components/contact-landlord";
import { problemLabel, type Claim } from "@/lib/activity";
import { shortDate, teamReplyTime, teamWhatsApp } from "@/lib/plus";

const statusChip: Record<Claim["status"], { label: string; tone: string }> = {
  received: { label: "Received", tone: "bg-muted text-foreground" },
  reviewing: { label: "We're checking", tone: "bg-amber-500/15 text-amber-800" },
  refunded: { label: "Refund sent", tone: "bg-emerald-600/10 text-emerald-700" },
  credited: { label: "Credit added", tone: "bg-emerald-600/10 text-emerald-700" },
  declined: { label: "Not approved", tone: "bg-destructive/10 text-destructive" },
};

export function ClaimCard({ claim }: { claim: Claim }) {
  const chip = statusChip[claim.status];
  const finished =
    claim.status === "refunded" || claim.status === "credited" || claim.status === "declined";
  const last =
    claim.status === "declined"
      ? "We couldn't confirm the problem"
      : claim.outcome === "refund"
        ? claim.status === "refunded"
          ? `Refund sent to +260 ${claim.phone}`
          : `Refund to +260 ${claim.phone}`
        : claim.status === "credited"
          ? "30 more days of Plus added"
          : "30 free days of Plus";

  const steps = [
    { label: "Request received", hint: shortDate(claim.createdAt), state: "done" as const },
    {
      label: "Our team checks the home",
      hint: finished ? "Done" : "Within 2 working days",
      state: finished ? ("done" as const) : ("current" as const),
    },
    {
      label: last,
      hint: finished ? "" : "Once it's confirmed",
      state: finished
        ? claim.status === "declined"
          ? ("failed" as const)
          : ("done" as const)
        : ("todo" as const),
    },
  ];

  return (
    <div className="rounded-2xl border p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="line-clamp-2 font-semibold text-pretty">{claim.homeName}</p>
          <p className="text-sm text-muted-foreground">
            {problemLabel[claim.problem]} ·{" "}
            <span className="whitespace-nowrap">Ref {claim.reference}</span>
          </p>
        </div>
        <span
          className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${chip.tone}`}
        >
          {chip.label}
        </span>
      </div>
      <ol className="mt-5 space-y-0">
        {steps.map((step, i) => (
          <li key={step.label} className="relative flex gap-3 pb-5 last:pb-0">
            {i < steps.length - 1 && (
              <span
                aria-hidden
                className={`absolute left-[11px] top-6 h-[calc(100%-20px)] w-0.5 ${step.state === "done" ? "bg-emerald-600" : "bg-border"}`}
              />
            )}
            <span
              className={`relative flex size-6 shrink-0 items-center justify-center rounded-full ${
                step.state === "done"
                  ? "bg-emerald-600 text-white"
                  : step.state === "failed"
                    ? "bg-destructive text-white"
                    : step.state === "current"
                      ? "border-2 border-amber-500 bg-background"
                      : "border-2 bg-background"
              }`}
            >
              {step.state === "done" && <Check className="size-3.5" strokeWidth={3} />}
              {step.state === "failed" && <X className="size-3.5" strokeWidth={3} />}
              {step.state === "current" && (
                <span className="size-2 animate-pulse rounded-full bg-amber-500" />
              )}
            </span>
            <span className="min-w-0 pt-0.5">
              <span
                className={`block text-sm font-semibold ${step.state === "todo" ? "text-muted-foreground" : ""}`}
              >
                {step.label}
              </span>
              {step.hint && (
                <span className="block text-xs text-muted-foreground">{step.hint}</span>
              )}
            </span>
          </li>
        ))}
      </ol>
      {claim.status === "declined" && (
        <p className="mt-4 rounded-xl bg-muted p-3 text-sm text-muted-foreground">
          If you have more proof, like screenshots or receipts,{" "}
          <a
            href={whatsappLink({
              phone: teamWhatsApp,
              message: `Hi Instayhomes, about my Money-back Promise request ${claim.reference}.`,
            })}
            target="_blank"
            rel="noreferrer"
            className="rounded-sm font-semibold text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            send it to our team
          </a>
          . We reply {teamReplyTime}.
        </p>
      )}
    </div>
  );
}
