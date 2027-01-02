// Plus at a glance: how long is left, and a renew button when it's ending or over.
import { Link } from "@tanstack/react-router";
import { Clock, RotateCw, Sparkles } from "@/components/icons";
import { button } from "@/components/calm-ui";
import { planPrice, PLUS_DAYS, shortDate, type PlusStatus, usePlanPrices } from "@/lib/plus";

export function RenewButton({
  status,
  from,
  className = "",
}: {
  status: PlusStatus;
  from: string;
  className?: string;
}) {
  const plan = status.state === "none" ? undefined : status.plan.id;
  return (
    <Link to="/plans" search={{ from, plan }} className={`${button.primary} ${className}`}>
      {status.state === "none" ? <Sparkles className="size-4" /> : <RotateCw className="size-4" />}{" "}
      {status.state === "none" ? "Get Plus" : "Renew Plus"}
    </Link>
  );
}

export function PlusStatusCard({
  status,
  from,
  compact = false,
}: {
  status: PlusStatus;
  from: string;
  compact?: boolean;
}) {
  usePlanPrices();
  if (status.state === "none") {
    return (
      <div className="rounded-2xl border bg-card p-4">
        <p className="type-title flex items-center gap-2">
          <Sparkles className="size-4 text-primary" /> No Plus yet
        </p>
        <p className="mt-1 text-muted-foreground">
          Browsing is free. One payment, from {planPrice("self-service")}, lets you chat with every
          landlord for {PLUS_DAYS} days.
        </p>
        <RenewButton status={status} from={from} className="mt-3" />
      </div>
    );
  }

  const { plan, daysLeft, endsAt } = status;
  if (status.state === "ended") {
    return (
      <div className="rounded-2xl border bg-card p-4">
        <p className="type-title">Your Plus ended on {shortDate(endsAt)}</p>
        <p className="mt-1 text-muted-foreground">
          You can still browse and save homes. Renew {plan.name} ({plan.price}) to chat with
          landlords again.
        </p>
        <RenewButton status={status} from={from} className="mt-3" />
      </div>
    );
  }

  const ending = status.state === "ending";
  const used = Math.min(1, Math.max(0, (PLUS_DAYS - daysLeft) / PLUS_DAYS));
  return (
    <div className="rounded-2xl border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-xs font-medium ${
              ending
                ? "border-warning/30 bg-warning/10 text-[color-mix(in_oklch,var(--warning),black_40%)]"
                : "border-success/30 bg-success/10 text-success"
            }`}
          >
            {ending ? "Ending soon" : "Plus is on"} · {plan.name}
          </p>
          <p className="type-stat mt-2">
            {daysLeft} {daysLeft === 1 ? "day" : "days"} left
          </p>
          <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <Clock className="size-4 shrink-0" /> Until {shortDate(endsAt)}. It doesn&apos;t renew
            by itself.
          </p>
        </div>
        {!compact && !ending && (
          <Link to="/search" className={button.outline}>
            Find homes
          </Link>
        )}
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div
          className={`h-full rounded-full ${ending ? "bg-warning" : "bg-success"}`}
          style={{ width: `${(1 - used) * 100}%` }}
        />
      </div>
      {ending && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <RenewButton status={status} from={from} />
          <p className="text-xs text-muted-foreground">
            Renewing now adds {PLUS_DAYS} days after {shortDate(endsAt)}.
          </p>
        </div>
      )}
    </div>
  );
}
