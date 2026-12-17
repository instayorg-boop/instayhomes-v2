// The plans stay visible on the payment page: three tiles, the chosen one highlighted. Picking a
// tile only changes which plan the page is about; paying still happens in the form below.
import { plans, type PlanId } from "@/lib/plus";
import { planPitch } from "@/lib/plan-pitch";
import { cn } from "@/lib/utils";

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
      <div
        role="radiogroup"
        aria-labelledby="plan-picker-label"
        className="mt-2 grid grid-cols-3 gap-2"
      >
        {plans.map((plan) => {
          const on = plan.id === value;
          return (
            <button
              key={plan.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(plan.id)}
              className={cn(
                "flex min-h-[88px] flex-col items-start justify-between rounded-xl bg-card p-3 text-left transition-[border-color,box-shadow,scale] duration-150 ease-out active:scale-[0.98]",
                on
                  ? "border-2 border-primary bg-muted shadow-sm"
                  : "border border-border hover:border-foreground/40",
              )}
            >
              <span className="text-[13px] font-semibold leading-tight">{plan.name}</span>
              <span>
                <span className="block text-lg font-semibold tabular-nums leading-none">
                  {plan.price}
                </span>
                <span
                  className={cn(
                    "mt-1 block text-[11px] leading-tight",
                    on ? "font-medium text-primary" : "text-muted-foreground",
                  )}
                >
                  {planPitch[plan.id].tag}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
