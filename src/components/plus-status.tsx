// Plus at a glance: how long is left, and a renew button when it's ending or over.
import { Link } from "@tanstack/react-router";
import { Clock, RotateCw, Sparkles } from "lucide-react";
import { PLUS_DAYS, shortDate, type PlusStatus } from "@/lib/plus";

const press =
  "transition-[scale,background-color,border-color,color] duration-150 ease-out active:scale-[0.97]";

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
    <Link
      to="/plans"
      search={{ from, plan }}
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 ${press} ${className}`}
    >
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
  if (status.state === "none") {
    return (
      <div className="rounded-2xl border p-5">
        <p className="flex items-center gap-2 font-semibold">
          <Sparkles className="size-4 text-primary" /> No Plus yet
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Browsing is free. One payment, from K199, lets you chat with every landlord for{" "}
          {PLUS_DAYS} days.
        </p>
        <RenewButton status={status} from={from} className="mt-4" />
      </div>
    );
  }

  const { plan, daysLeft, endsAt } = status;
  if (status.state === "ended") {
    return (
      <div className="rounded-2xl bg-muted p-5">
        <p className="font-semibold">Your Plus ended on {shortDate(endsAt)}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          You can still browse and save homes. Renew {plan.name} ({plan.price}) to chat with
          landlords again.
        </p>
        <RenewButton status={status} from={from} className="mt-4" />
      </div>
    );
  }

  const ending = status.state === "ending";
  const used = Math.min(1, Math.max(0, (PLUS_DAYS - daysLeft) / PLUS_DAYS));
  return (
    <div className={`rounded-2xl p-5 ${ending ? "bg-amber-500/10" : "bg-emerald-600/[0.07]"}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p
            className={`text-xs font-semibold uppercase tracking-wide ${ending ? "text-amber-800" : "text-emerald-700"}`}
          >
            {ending ? "Ending soon" : "Plus is on"} · {plan.name}
          </p>
          <p className="mt-1 text-2xl font-medium tracking-[-0.04em]">
            {daysLeft} {daysLeft === 1 ? "day" : "days"} left
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="size-3.5" /> Until {shortDate(endsAt)}. It doesn't renew by itself.
          </p>
        </div>
        {!compact && !ending && (
          <Link
            to="/search"
            className={`inline-flex min-h-9 shrink-0 items-center rounded-full bg-background px-3.5 text-sm font-semibold shadow-xs hover:bg-background/70 ${press}`}
          >
            Find homes
          </Link>
        )}
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
        <div
          className={`h-full rounded-full ${ending ? "bg-amber-500" : "bg-emerald-600"}`}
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
