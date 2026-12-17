// The plans stay visible on the payment page: three tiles, the chosen one highlighted. Picking a
// tile only changes which plan the page is about; paying still happens in the form below.
import { plans, type PlanId } from "@/lib/plus";
import { checkoutPopularPlanId, planPitch } from "@/lib/plan-pitch";
import { cn } from "@/lib/utils";

// Biggest price first, so the cheaper plans read as the sensible way in.
const order: PlanId[] = ["international", "assisted", "self-service"];

export function PlanPicker({
  value,
  onChange,
  onCompare,
}: {
  value: PlanId;
  onChange: (id: PlanId) => void;
  onCompare: () => void;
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
        {order.map((id) => {
          const plan = plans.find((option) => option.id === id);
          if (!plan) return null;
          const on = plan.id === value;
          const popular = plan.id === checkoutPopularPlanId;
          return (
            <button
              key={plan.id}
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
                  on ? "border-[6px] border-primary" : "border-[1.5px] border-muted-foreground/50",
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
                  {planPitch[plan.id].tag}
                </span>
              </span>
              <span className="shrink-0 text-lg font-semibold tabular-nums">{plan.price}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
