import { describe, expect, it } from "vitest";
import { addDays, userStatus, userTotals, type AdminDb, type Subscription } from "@/lib/admin-users";

const NOW = Date.parse("2026-11-29T12:00:00Z");

describe("admin user status", () => {
  const base: AdminDb = { users: [], payments: [], subscriptions: [], notes: [], activity: [] };
  const sub = (startsAt: string, extra: Partial<Subscription> = {}): Subscription =>
    ({ id: "s", userId: "u", paymentId: "p", plan: "self-service", startsAt, endsAt: addDays(startsAt, 30), endedAt: null, ...extra });
  const pay = (status: "succeeded" | "failed", createdAt: string) =>
    ({ id: createdAt, userId: "u", plan: "self-service" as const, amount: 199, currency: "ZMW" as const, method: "mtn-momo" as const, channel: "online" as const, status, failureReason: status === "failed" ? "Insufficient funds" : null, reference: null, promoCode: null, createdAt, recordedBy: null, refundedAt: null, refundReason: null, refundedBy: null });

  it("never paid", () => expect(userStatus(base, "u", NOW).kind).toBe("signed-up"));
  it("tried to pay and failed", () => expect(userStatus({ ...base, payments: [pay("failed", "2026-11-27T10:00:00Z")] }, "u", NOW).kind).toBe("payment-failed"));
  it("active with days left", () => {
    const s = userStatus({ ...base, subscriptions: [sub("2026-11-20")] }, "u", NOW);
    expect(s.kind).toBe("active");
    expect(s.daysLeft).toBe(21);
  });
  it("expiring at 7 days or less", () => expect(userStatus({ ...base, subscriptions: [sub("2026-11-05")] }, "u", NOW).kind).toBe("expiring"));
  it("expired, and ended early counts as expired", () => {
    expect(userStatus({ ...base, subscriptions: [sub("2026-10-01")] }, "u", NOW).kind).toBe("expired");
    expect(userStatus({ ...base, subscriptions: [sub("2026-11-20", { endedAt: "2026-11-21T00:00:00Z" })] }, "u", NOW).kind).toBe("expired");
  });
  it("a failed retry after access ran out shows as payment failed", () => {
    const s = userStatus({ ...base, subscriptions: [sub("2026-10-01")], payments: [pay("succeeded", "2026-10-01T09:00:00Z"), pay("failed", "2026-11-25T09:00:00Z")] }, "u", NOW);
    expect(s.kind).toBe("payment-failed");
  });
  it("totals leave out failed and refunded payments", () => {
    const refunded = { ...pay("succeeded", "2026-11-02T09:00:00Z"), id: "r", refundedAt: "2026-11-03T09:00:00Z" };
    expect(userTotals({ ...base, payments: [pay("succeeded", "2026-11-01T09:00:00Z"), pay("failed", "2026-11-02T08:00:00Z"), refunded] }, "u")).toEqual({ ZMW: 199, USD: 0 });
  });
});
