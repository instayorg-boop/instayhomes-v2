import { describe, expect, it } from "vitest";
import {
  CARD_PAYMENTS_PAUSED,
  cardPaymentsAvailable,
  cardPaymentsOpen,
  paymentFunctionName,
} from "@/lib/payment-provider";

describe("payment gateway selection", () => {
  it("keeps Lenco as the default and for all non-Lipila values", () => {
    expect(paymentFunctionName(undefined)).toBe("payments");
    expect(paymentFunctionName("lenco")).toBe("payments");
    expect(paymentFunctionName("unexpected")).toBe("payments");
  });

  it("selects the isolated Lipila Edge Function when requested", () => {
    expect(paymentFunctionName("lipila")).toBe("lipila-payments");
  });
});

describe("card payment availability", () => {
  it("offers cards only through Lipila", () => {
    expect(cardPaymentsAvailable("lipila")).toBe(true);
    expect(cardPaymentsAvailable("lenco")).toBe(false);
    expect(cardPaymentsAvailable(undefined)).toBe(false);
  });
});

describe("card payment pause", () => {
  it("keeps card checkout closed while paused", () => {
    expect(CARD_PAYMENTS_PAUSED).toBe(true);
    expect(cardPaymentsOpen("lipila")).toBe(false);
  });

  it("opens card checkout through Lipila once unpaused", () => {
    expect(cardPaymentsOpen("lipila", false)).toBe(true);
    expect(cardPaymentsOpen("lenco", false)).toBe(false);
  });
});
