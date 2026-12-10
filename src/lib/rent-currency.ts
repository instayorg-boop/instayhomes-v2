import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

export type RentCurrency = "ZMW" | "USD";
export type RentRate = { usdPerZmw: number; updatedAt: string; cachedAt: number };

const currencyStorageKey = "instay-rent-display-currency";
const rateStorageKey = "instay-zmw-usd-display-rate";
const currencyEvent = "instay-rent-currency-change";
const rateMaxAge = 24 * 60 * 60 * 1000;
let inMemoryCurrency: RentCurrency = "ZMW";

function readCurrency(): RentCurrency {
  if (typeof window === "undefined") return "ZMW";
  try {
    inMemoryCurrency = window.localStorage.getItem(currencyStorageKey) === "USD" ? "USD" : "ZMW";
    return inMemoryCurrency;
  } catch {
    return inMemoryCurrency;
  }
}

function subscribeCurrency(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const notify = () => onChange();
  window.addEventListener(currencyEvent, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(currencyEvent, notify);
    window.removeEventListener("storage", notify);
  };
}

export function useRentCurrency() {
  const currency = useSyncExternalStore(subscribeCurrency, readCurrency, () => "ZMW");
  const setCurrency = (next: RentCurrency) => {
    inMemoryCurrency = next;
    try {
      window.localStorage.setItem(currencyStorageKey, next);
    } catch {
      // Keep the selection active for this page even when storage is unavailable.
    }
    window.dispatchEvent(new Event(currencyEvent));
  };
  return { currency, setCurrency };
}

function readCachedRate(): RentRate | null {
  try {
    const raw = window.localStorage.getItem(rateStorageKey);
    if (!raw) return null;
    const cached: unknown = JSON.parse(raw);
    if (typeof cached !== "object" || cached === null) return null;
    const value = cached as Record<string, unknown>;
    if (
      typeof value["usdPerZmw"] !== "number" ||
      !Number.isFinite(value["usdPerZmw"]) ||
      value["usdPerZmw"] <= 0 ||
      typeof value["updatedAt"] !== "string" ||
      typeof value["cachedAt"] !== "number" ||
      Date.now() - value["cachedAt"] < 0 ||
      Date.now() - value["cachedAt"] >= rateMaxAge
    ) {
      return null;
    }
    return value as RentRate;
  } catch {
    return null;
  }
}

async function fetchZmwUsdRate(signal: AbortSignal): Promise<RentRate> {
  const cached = readCachedRate();
  if (cached) return cached;

  const response = await fetch("https://open.er-api.com/v6/latest/ZMW", { signal });
  if (!response.ok) {
    throw new Error(`Exchange-rate request failed with HTTP ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (typeof payload !== "object" || payload === null) {
    throw new Error("Exchange-rate response was invalid");
  }
  const data = payload as Record<string, unknown>;
  const rates = data["rates"];
  const usdRate =
    typeof rates === "object" && rates !== null
      ? (rates as Record<string, unknown>)["USD"]
      : undefined;
  if (
    data["result"] !== "success" ||
    data["base_code"] !== "ZMW" ||
    typeof usdRate !== "number" ||
    !Number.isFinite(usdRate) ||
    usdRate <= 0 ||
    typeof data["time_last_update_utc"] !== "string"
  ) {
    throw new Error("Exchange-rate response did not contain a valid ZMW to USD rate");
  }

  const rate: RentRate = {
    usdPerZmw: usdRate,
    updatedAt: data["time_last_update_utc"],
    cachedAt: Date.now(),
  };
  try {
    window.localStorage.setItem(rateStorageKey, JSON.stringify(rate));
  } catch {
    // The query cache still keeps this rate for the current session.
  }
  return rate;
}

export function useZmwUsdRate(enabled: boolean) {
  return useQuery({
    queryKey: ["rent-currency-rate", "ZMW", "USD"],
    queryFn: ({ signal }) => fetchZmwUsdRate(signal),
    enabled,
    staleTime: rateMaxAge,
    retry: false,
  });
}
