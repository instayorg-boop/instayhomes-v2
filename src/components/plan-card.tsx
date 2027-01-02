import type { ReactNode } from "react";
import { earlyPriceOf, type Plan } from "@/lib/plus";
import { cn } from "@/lib/utils";
import {
  CalendarDays,
  Check,
  CreditCard,
  Globe,
  MessageSquareText,
  Users,
} from "@/components/icons";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { useRentCurrency, useZmwUsdRate } from "@/lib/rent-currency";

export function PlanFeatureIcon({ feature }: { feature: string }) {
  const value = feature.toLowerCase();
  if (value.includes("contact") || value.includes("whatsapp")) {
    return <WhatsAppIcon className="size-4 text-[#128C4A]" />;
  }
  if (value.includes("helper") || value.includes("dedicated person")) {
    return <Users className="size-4 text-muted-foreground" />;
  }
  if (value.includes("viewing")) {
    return <CalendarDays className="size-4 text-muted-foreground" />;
  }
  if (value.includes("abroad")) {
    return <Globe className="size-4 text-muted-foreground" />;
  }
  if (value.includes("dollar") || value.includes("pay until")) {
    return <CreditCard className="size-4 text-muted-foreground" />;
  }
  return <MessageSquareText className="size-4 text-muted-foreground" />;
}

/** The green ticked circle used in every "what's included" list. */
export function PlanTick({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full bg-success/15 text-success",
        className,
      )}
      aria-hidden
    >
      <Check className="size-3" strokeWidth={3} />
    </span>
  );
}

export function PlanCard({
  plan,
  badge,
  price,
  priceAmount = plan.amount,
  billing,
  selected = false,
  badgeLabel,
  highlight = false,
  action,
  features,
  footer,
}: {
  plan: Plan;
  badge: "recommended" | "international" | "standard";
  price: ReactNode;
  priceAmount?: number;
  billing: string;
  selected?: boolean;
  /** Overrides the badge wording; the badge style still follows `badge`. */
  badgeLabel?: string;
  /** Accent border and soft shadow for the plan we want most people to pick. */
  highlight?: boolean;
  action: ReactNode;
  features: ReactNode;
  footer?: ReactNode;
}) {
  const early = earlyPriceOf(plan);
  // A promo code already crosses out the plan price, so the regular price moves into the note.
  const promoShown = priceAmount < plan.amount;
  const { currency } = useRentCurrency();
  const rate = useZmwUsdRate(currency === "USD" && plan.currency === "ZMW");
  const estimatedPrice =
    plan.currency === "ZMW" && currency === "USD" && rate.data && !rate.isError
      ? new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        }).format(priceAmount * rate.data.usdPerZmw)
      : null;

  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border bg-card text-center",
        (selected || highlight) && "border-primary",
        highlight &&
          "border-2 shadow-[0_12px_32px_-16px_color-mix(in_oklab,var(--primary)_55%,transparent)]",
      )}
    >
      {badge === "recommended" ? (
        <p className="border-b bg-tint py-1.5 text-xs font-medium text-primary">
          {badgeLabel ?? "Recommended"}
        </p>
      ) : badge === "international" ? (
        <p className="border-b bg-info/10 py-1.5 text-xs font-medium text-info">
          {badgeLabel ?? "For students moving from abroad"}
        </p>
      ) : badgeLabel ? (
        <p className="border-b bg-muted py-1.5 text-xs font-medium text-muted-foreground">
          {badgeLabel}
        </p>
      ) : (
        <p className="invisible border-b py-1.5 text-xs" aria-hidden>
          Recommended
        </p>
      )}
      <div className="flex flex-1 flex-col px-4 pb-2 pt-4">
        <h2 className="type-title">{plan.name}</h2>
        <p className="type-stat mt-2">
          {estimatedPrice ? (
            <span className="inline-flex flex-col leading-tight">
              <span>≈{estimatedPrice}</span>
              <span className="text-sm font-normal text-muted-foreground">{price} ZMW · est.</span>
            </span>
          ) : (
            <>
              {price}
              <span className="ml-1 align-middle font-sans text-xs font-medium text-muted-foreground">
                {plan.currency}
              </span>
              {early && !promoShown && (
                <s className="ml-2 align-middle font-sans text-sm font-normal text-muted-foreground">
                  <span className="sr-only">Regular price </span>
                  {early.regularPrice}
                </s>
              )}
            </>
          )}
        </p>
        {early && (
          <p className="mx-auto mt-1.5 w-fit rounded-full bg-tint px-2.5 py-0.5 text-xs font-medium text-primary">
            {promoShown
              ? `Early price until ${early.lastDay}, then ${early.regularPrice}`
              : `Early price ${plan.price}, until ${early.lastDay}`}
          </p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">{billing}</p>
        {action}
        {features}
      </div>
      {footer != null && (
        <div className="mt-4 border-t px-4 py-3 text-[13px] text-muted-foreground">{footer}</div>
      )}
    </article>
  );
}
