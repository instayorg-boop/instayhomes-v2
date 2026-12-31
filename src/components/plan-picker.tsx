// The plans stay visible on the payment page: three tiles, the chosen one highlighted. Picking a
// tile only changes which plan the page is about; paying still happens in the form below.
import { Fragment } from "react";
import { earlyPriceOf, plans, type Plan, type PlanId } from "@/lib/plus";
import { checkoutPopularPlanId, planPitch } from "@/lib/plan-pitch";
import { cn } from "@/lib/utils";

// Biggest price first, so the cheaper plans read as the sensible way in.
const order: PlanId[] = ["international", "assisted", "self-service"];

const localOrder: PlanId[] = ["assisted", "self-service", "international"];

/** After choosing a home: the two kwacha plans say who does the work, then International on its own below. */
const localTag: Partial<Record<PlanId, string>> = {
  assisted: "We shortlist rooms and set up your viewings",
  "self-service": "You message landlords and view on your own",
  international: "Pay after you choose a home",
};

export function PlanPicker({
  value,
  onChange,
  onCompare,
  local = false,
}: {
  value: PlanId;
  onChange: (id: PlanId) => void;
  onCompare: () => void;
  local?: boolean;
}) {
  return (
    <div className="mt-4">
      <div className="flex items-baseline justify-between gap-3">
        <p id="plan-picker-label" className="text-sm font-medium">
          Your plan
        </p>
        <button
          type="button"
          onClick={onCompare}
          className="text-[13px] font-medium text-primary underline-offset-4 hover:underline"
        >
          Compare in detail
        </button>
      </div>
      <div role="radiogroup" aria-labelledby="plan-picker-label" className="mt-2 space-y-2">
        {(local ? localOrder : order).map((id) => {
          const plan = plans.find((option) => option.id === id);
          if (!plan) return null;
          const on = plan.id === value;
          const popular = !local && plan.id === checkoutPopularPlanId;
          return (
            <Fragment key={plan.id}>
              {local && plan.id === "international" && (
                <p aria-hidden className="pt-2 text-[13px] font-medium">
                  Coming from another country?
                </p>
              )}
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange(plan.id)}
                className={cn(
                  "flex min-h-14 w-full items-center gap-3 rounded-xl bg-card px-3.5 py-2.5 text-left transition-[border-color,background-color,scale] duration-150 ease-out active:scale-[0.99]",
                  on
                    ? "border-2 border-primary bg-tint"
                    : "border border-border hover:border-foreground/40",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "box-border size-5 shrink-0 rounded-full bg-card transition-[border-width,border-color] duration-150 ease-out",
                    on
                      ? "border-[6px] border-primary"
                      : "border-[1.5px] border-muted-foreground/50",
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-[15px] font-semibold leading-tight">{plan.name}</span>
                    {popular && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium leading-none text-primary-foreground">
                        Most popular
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {(local && localTag[plan.id]) || planPitch[plan.id].tag}
                  </span>
                </span>
                <PickerPrice plan={plan} />
              </button>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

/** The plan's price on its row, with the regular price and the early price's last day under it. */
function PickerPrice({ plan }: { plan: Plan }) {
  const early = earlyPriceOf(plan);
  if (!early) {
    return <span className="shrink-0 text-lg font-semibold tabular-nums">{plan.price}</span>;
  }
  return (
    <span className="flex shrink-0 flex-col items-end leading-tight">
      <span className="text-lg font-semibold tabular-nums">
        {plan.price}
        <s className="ml-1.5 text-xs font-normal text-muted-foreground">
          <span className="sr-only">Regular price </span>
          {early.regularPrice}
        </s>
      </span>
      <span className="text-[11px] font-medium text-primary">
        Early price until {early.lastDay}
      </span>
    </span>
  );
}
