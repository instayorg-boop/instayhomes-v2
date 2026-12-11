import { beforeEach, describe, expect, it } from "vitest";
import {
  clearPendingPayment,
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
