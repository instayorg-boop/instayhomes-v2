// Money and plan labels shared by the admin pages.
import { plans, type PlanId } from "@/lib/plus";

/** Whole amounts stay whole (K1,045); amounts with ngwee or cents always show two places (K104.50, $42.50). */
export const formatMoney = (amount: number, currency: "ZMW" | "USD") => {
  const whole = Number.isInteger(amount);
  const n = amount.toLocaleString("en-US", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return currency === "ZMW" ? `K${n}` : `$${n}`;
};
export const planName = (id: PlanId) => plans.find((p) => p.id === id)?.name ?? id;
