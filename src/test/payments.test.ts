import { beforeEach, describe, expect, it } from "vitest";
import {
  clearPendingPayment,
  isSafeCheckoutUrl,
  PaymentError,
  paymentStartMayHaveReachedProvider,
  readPendingPayment,
  savePendingPayment,
  type PendingPaymentAttempt,
} from "@/lib/payments";

const attempt: PendingPaymentAttempt = {
  reference: "IH-ABC123",
  userId: "user-1",
  planId: "self-service",
  startedAt: 1_800_000_000_000,
};

describe("pending payment recovery", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("persists an attempt so a reload can resume checking the same reference", () => {
    expect(savePendingPayment(attempt)).toBe(true);
    expect(readPendingPayment()).toEqual(attempt);
  });

  it("clears only the payment that has reached a final status", () => {
    savePendingPayment(attempt);

    clearPendingPayment("different-reference");
    expect(readPendingPayment()).toEqual(attempt);

    clearPendingPayment(attempt.reference);
    expect(readPendingPayment()).toBeNull();
  });

  it("ignores malformed stored data", () => {
    window.sessionStorage.setItem("instayhomes-pending-payment", "{");

    expect(readPendingPayment()).toBeNull();
  });

  it("treats server and network errors as an uncertain payment start", () => {
    expect(paymentStartMayHaveReachedProvider(new PaymentError("Invalid phone", 400))).toBe(false);
    expect(paymentStartMayHaveReachedProvider(new PaymentError("Provider timeout", 500))).toBe(
      true,
    );
    expect(paymentStartMayHaveReachedProvider(new TypeError("Network error"))).toBe(true);
  });
});

describe("card checkout", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("remembers that an attempt was a card payment across the redirect", () => {
    savePendingPayment({ ...attempt, method: "card" });
    expect(readPendingPayment()?.method).toBe("card");
  });

  it("ignores an unknown method in stored attempts", () => {
    window.sessionStorage.setItem(
      "instayhomes-pending-payment",
      JSON.stringify({ ...attempt, method: "other" }),
    );
    expect(readPendingPayment()).toEqual(attempt);
  });

  it("only redirects to https checkout pages", () => {
    expect(isSafeCheckoutUrl("https://checkout.primenetpay.com/payment-checkout/x")).toBe(true);
    expect(isSafeCheckoutUrl("http://checkout.example.com")).toBe(false);
    expect(isSafeCheckoutUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeCheckoutUrl("not a url")).toBe(false);
    expect(isSafeCheckoutUrl(null)).toBe(false);
  });
});
