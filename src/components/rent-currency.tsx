import { formatKwacha } from "@/lib/homes";
import { useRentCurrency, useZmwUsdRate } from "@/lib/rent-currency";
import { cn } from "@/lib/utils";

export function RentCurrencyControl({
  className,
  helperText = "USD rent values are estimates; rent is set in kwacha.",
}: {
  className?: string;
  helperText?: string;
}) {
  const { currency, setCurrency } = useRentCurrency();
  const rate = useZmwUsdRate(currency === "USD");

  return (
    <div className={cn("flex flex-col items-end gap-1", className)}>
      <div
        role="group"
        aria-label="Price display currency"
        className="inline-flex rounded-lg bg-muted p-0.5"
      >
        {(["ZMW", "USD"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={currency === option}
            onClick={() => setCurrency(option)}
            className={cn(
              "min-h-8 rounded-md px-2.5 text-xs font-medium transition-colors",
              currency === option
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option === "USD" ? "USD est." : option}
          </button>
        ))}
      </div>
      {currency === "USD" && (
        <p className="max-w-56 text-[10px] leading-4 text-muted-foreground">
          {rate.isLoading ? (
            <span role="status">Loading estimate…</span>
          ) : rate.isError ? (
            <span role="status">USD estimate unavailable; showing original prices.</span>
          ) : (
            <>
              {helperText}{" "}
              <a
                href="https://www.exchangerate-api.com"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                Rates by ExchangeRate-API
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
