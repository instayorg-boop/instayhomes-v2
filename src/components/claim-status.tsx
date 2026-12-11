// A Money-back Promise request and where it's up to: received → checking → refund or credit.
import { Check, X } from "@/components/icons";
import { link as inlineLink } from "@/components/calm-ui";
import { teamChatLink } from "@/components/contact-landlord";
import { problemLabel, type Claim } from "@/lib/activity";
import { shortDate, teamReplyTime } from "@/lib/plus";

const statusChip: Record<Claim["status"], { label: string; tone: string }> = {
  received: { label: "Received", tone: "bg-muted" },
  reviewing: {
    label: "We're checking",
    tone: "border-warning/30 bg-warning/10 text-[color-mix(in_oklch,var(--warning),black_40%)]",
  },
  refunded: { label: "Refund sent", tone: "border-success/30 bg-success/10 text-success" },
  credited: { label: "Credit added", tone: "border-success/30 bg-success/10 text-success" },
  declined: {
    label: "Not approved",
    tone: "border-destructive/30 bg-destructive/10 text-destructive",
  },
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
  const teamLink = teamChatLink(
    `Hi Instay Homes, about my Money-back Promise request ${claim.reference}.`,
  );

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div className="flex min-h-12 items-start justify-between gap-3 border-b px-4 py-2">
        <div className="min-w-0">
          <p className="type-title line-clamp-2 text-pretty">{claim.homeName}</p>
          <p className="text-[13px] text-muted-foreground">
            {problemLabel[claim.problem]} ·{" "}
            <span className="whitespace-nowrap tabular-nums">Ref {claim.reference}</span>
          </p>
        </div>
        <span
          className={`mt-0.5 shrink-0 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-xs font-medium ${chip.tone}`}
        >
          {chip.label}
        </span>
      </div>
      <div className="px-4 py-3">
        <ol>
          {steps.map((step, i) => (
            <li key={step.label} className="relative flex gap-3 pb-4 last:pb-0">
              {i < steps.length - 1 && (
                <span
                  aria-hidden
                  className={`absolute left-[9.5px] top-5 h-[calc(100%-20px)] w-px ${step.state === "done" ? "bg-success" : "bg-border"}`}
                />
              )}
              <span
                className={`relative grid size-5 shrink-0 place-items-center rounded-full ${
                  step.state === "done"
                    ? "bg-success text-white"
                    : step.state === "failed"
                      ? "bg-destructive text-white"
                      : step.state === "current"
                        ? "border border-warning bg-card"
                        : "border bg-card"
                }`}
              >
                {step.state === "done" && <Check className="size-3" />}
                {step.state === "failed" && <X className="size-3" />}
                {step.state === "current" && (
                  <span className="size-1.5 animate-pulse rounded-full bg-warning" />
                )}
              </span>
              <span className="min-w-0">
                <span
                  className={`block font-medium ${step.state === "todo" ? "text-muted-foreground" : ""}`}
                >
                  {step.label}
                </span>
                {step.hint && (
                  <span className="block text-xs tabular-nums text-muted-foreground">
                    {step.hint}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>
        {claim.status === "declined" && teamLink && (
          <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-[13px] text-muted-foreground">
            If you have more proof, like screenshots or receipts,{" "}
            <a href={teamLink} target="_blank" rel="noreferrer" className={inlineLink}>
              send it to our team
            </a>
            . We reply {teamReplyTime}.
          </p>
        )}
      </div>
    </div>
  );
}
