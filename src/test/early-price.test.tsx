import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { currentPlanPrices, earlyPlanPrices, type PlanPriceTable } from "@/lib/db/plan-prices";
import { builtInPlanPrices, earlyLastDay, earlyPriceOf, planById, planPrice } from "@/lib/plus";
import { PlanCard } from "@/components/plan-card";

// Midnight on Monday 4 January 2027 in Lusaka (UTC+2).
const END = Date.parse("2027-01-04T00:00:00+02:00");
const table: PlanPriceTable = {
  "self-service": { amount: 199, regular: 249, earlyEndsAt: END },
  assisted: { amount: 399, regular: 449, earlyEndsAt: END },
};

afterEach(() => vi.useRealTimers());

describe("early plan prices", () => {
  it("charges and shows the early price until the end, then the regular price", () => {
    expect(currentPlanPrices(table, END - 1)).toEqual({ "self-service": 199, assisted: 399 });
    expect(currentPlanPrices(table, END)).toEqual({ "self-service": 249, assisted: 449 });
  });

  it("lists early prices only while they run", () => {
    expect(earlyPlanPrices(table, END - 1)).toEqual({
      "self-service": { regular: 249, endsAt: END },
      assisted: { regular: 449, endsAt: END },
    });
    expect(earlyPlanPrices(table, END)).toEqual({});
  });

  it("leaves plans with no early price alone", () => {
    const plain: PlanPriceTable = {
      "self-service": { amount: 249, regular: null, earlyEndsAt: null },
    };
    expect(currentPlanPrices(plain)).toEqual({ "self-service": 249 });
    expect(earlyPlanPrices(plain)).toEqual({});
  });

  it("names Sunday 3 January as the last day, in Lusaka time", () => {
    expect(earlyLastDay(END)).toBe("3 January");
  });

  it("built-in prices match the database plan", () => {
    expect(builtInPlanPrices).toEqual(table);
  });

  it("switches the site's prices and wording at midnight in Lusaka", () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse("2027-01-03T23:59:00+02:00"));
    expect(planPrice("self-service")).toBe("K199");
    expect(planPrice("assisted")).toBe("K399");
    expect(earlyPriceOf(planById("self-service")!)).toMatchObject({
      regularPrice: "K249",
      lastDay: "3 January",
    });
    vi.setSystemTime(END);
    expect(planPrice("self-service")).toBe("K249");
    expect(planPrice("assisted")).toBe("K449");
    expect(earlyPriceOf(planById("self-service")!)).toBeNull();
    expect(earlyPriceOf(planById("international")!)).toBeNull();
  });

  it("plan cards show the early price beside the regular one, then the regular price alone", () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse("2027-01-01T09:00:00+02:00"));
    planPrice("self-service");
    const plan = planById("self-service")!;
    const card = () => (
      <QueryClientProvider client={new QueryClient()}>
        <PlanCard
          plan={plan}
          badge="standard"
          price={plan.price}
          billing=""
          action={null}
          features={null}
        />
      </QueryClientProvider>
    );
    const { unmount } = render(card());
    expect(screen.getByText("K249")).toBeTruthy();
    expect(screen.getByText("Early price K199, until 3 January")).toBeTruthy();
    unmount();

    vi.setSystemTime(Date.parse("2027-01-04T00:00:01+02:00"));
    planPrice("self-service");
    render(card());
    expect(screen.queryByText(/Early price/)).toBeNull();
    expect(screen.getByText("K249")).toBeTruthy();
  });
});
