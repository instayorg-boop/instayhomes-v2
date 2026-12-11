import { formatKwacha } from "@/lib/homes";
import { useRentCurrency, useZmwUsdRate } from "@/lib/rent-currency";
import { cn } from "@/lib/utils";

export function RentCurrencyControl({
  className,
  compact = false,
  helperText = "USD rent values are estimates; rent is set in kwacha.",
}: {
  className?: string;
  compact?: boolean;
  helperText?: string;
}) {
  const { currency, setCurrency } = useRentCurrency();
  const rate = useZmwUsdRate(currency === "USD");

  return (
    <div className={cn("flex flex-col items-end gap-1", className)}>
      <div
        role="group"
        aria-label="Price display currency"
        className="inline-flex shrink-0 whitespace-nowrap rounded-lg bg-muted p-0.5"
      >
        {(["ZMW", "USD"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={currency === option}
            onClick={() => setCurrency(option)}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-md font-medium transition-colors",
              compact ? "min-h-7 px-2 text-[11px]" : "min-h-8 px-2.5 text-xs",
              currency === option
                ? `bg-background text-foreground${compact ? "" : " shadow-sm"}`
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option === "USD" ? "USD est." : option}
          </button>
        ))}
      </div>
      {currency === "USD" && (
        <p
          title={compact ? helperText : undefined}
          className={cn(
            "text-[10px] leading-4 text-muted-foreground",
            compact ? "whitespace-nowrap" : "max-w-56",
          )}
        >
          {rate.isLoading ? (
            <span role="status">{compact ? "Loading rate…" : "Loading estimate…"}</span>
          ) : rate.isError ? (
            <span role="status">
              {compact
                ? "Rate unavailable; showing ZMW."
                : "USD estimate unavailable; showing original prices."}
            </span>
          ) : (
            <>
              {compact ? "Estimated · " : `${helperText} `}
              <a
                href="https://www.exchangerate-api.com"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                {compact ? "Rate source" : "Rates by ExchangeRate-API"}
              </a>
            </>
          )}
        </p>
      )}
    </div>
  );
}

export function RentPrice({ amount, className }: { amount: number; className?: string }) {
  const { currency } = useRentCurrency();
  const rate = useZmwUsdRate(currency === "USD");

  if (currency === "USD" && rate.data && !rate.isError) {
    const estimated = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount * rate.data.usdPerZmw);
    return (
      <span className={cn("inline-flex flex-col align-middle leading-tight", className)}>
        <span>≈{estimated}</span>
        <span className="text-[11px] font-normal text-muted-foreground">
          {formatKwacha(amount)} · est.
        </span>
      </span>
    );
  }

  return <span className={className}>{formatKwacha(amount)}</span>;
}
