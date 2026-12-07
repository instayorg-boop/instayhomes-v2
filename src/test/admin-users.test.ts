import { describe, expect, it } from "vitest";
import {
  addDays,
  fmtShortDate,
  primaryAction,
  userHistory,
  userPlan,
  usersToCsv,
  userStatus,
  userTotals,
  whatsappUrl,
  type AdminDb,
  type Subscription,
} from "@/lib/admin-users";

const NOW = Date.parse("2026-11-29T12:00:00Z");

describe("admin user status", () => {
  const base: AdminDb = { users: [], payments: [], subscriptions: [], notes: [], activity: [] };
  const sub = (startsAt: string, extra: Partial<Subscription> = {}): Subscription => ({
    id: "s",
    userId: "u",
    paymentId: "p",
    plan: "self-service",
    startsAt,
    endsAt: addDays(startsAt, 30),
    endedAt: null,
    ...extra,
  });
  const pay = (status: "succeeded" | "failed", createdAt: string) => ({
    id: createdAt,
    userId: "u",
    plan: "self-service" as const,
    amount: 199,
    currency: "ZMW" as const,
    method: "mtn-momo" as const,
    channel: "online" as const,
    status,
    failureReason: status === "failed" ? "Insufficient funds" : null,
    reference: null,
    promoCode: null,
    createdAt,
    recordedBy: null,
    refundedAt: null,
    refundReason: null,
    refundedBy: null,
  });

  it("never paid", () => expect(userStatus(base, "u", NOW).kind).toBe("signed-up"));
  it("tried to pay and failed", () =>
    expect(
      userStatus({ ...base, payments: [pay("failed", "2026-11-27T10:00:00Z")] }, "u", NOW).kind,
    ).toBe("payment-failed"));
  it("active with days left", () => {
    const s = userStatus({ ...base, subscriptions: [sub("2026-11-20")] }, "u", NOW);
    expect(s.kind).toBe("active");
    expect(s.daysLeft).toBe(21);
  });
  it("expiring at 7 days or less", () =>
    expect(userStatus({ ...base, subscriptions: [sub("2026-11-05")] }, "u", NOW).kind).toBe(
      "expiring",
    ));
  it("expired, and ended early counts as expired", () => {
    expect(userStatus({ ...base, subscriptions: [sub("2026-10-01")] }, "u", NOW).kind).toBe(
      "expired",
    );
    expect(
      userStatus(
        { ...base, subscriptions: [sub("2026-11-20", { endedAt: "2026-11-21T00:00:00Z" })] },
        "u",
        NOW,
      ).kind,
    ).toBe("expired");
  });
  it("a failed retry after access ran out shows as payment failed", () => {
    const s = userStatus(
      {
        ...base,
        subscriptions: [sub("2026-10-01")],
        payments: [pay("succeeded", "2026-10-01T09:00:00Z"), pay("failed", "2026-11-25T09:00:00Z")],
      },
      "u",
      NOW,
    );
    expect(s.kind).toBe("payment-failed");
  });
  it("totals leave out failed and refunded payments", () => {
    const refunded = {
      ...pay("succeeded", "2026-11-02T09:00:00Z"),
      id: "r",
      refundedAt: "2026-11-03T09:00:00Z",
    };
    expect(
      userTotals(
        {
          ...base,
          payments: [
            pay("succeeded", "2026-11-01T09:00:00Z"),
            pay("failed", "2026-11-02T08:00:00Z"),
            refunded,
          ],
        },
        "u",
      ),
    ).toEqual({ ZMW: 199, USD: 0 });
  });
});

describe("users list and drawer helpers", () => {
  const user = {
    id: "u",
    name: "Chipo Mulenga",
    email: "chipo@mail.com",
    phone: "+260 971 234 501",
    universityId: "unza",
    signedUpAt: "2026-11-01T18:20:00Z",
    source: "promo" as const,
    sourceDetail: 'Poster, "UNZA"',
    promoCode: "UNZA25",
  };
  const failed = {
    id: "p1",
    userId: "u",
    plan: "assisted" as const,
    amount: 399,
    currency: "ZMW" as const,
    method: "airtel-money" as const,
    channel: "online" as const,
    status: "failed" as const,
    failureReason: "Insufficient funds",
    reference: null,
    promoCode: null,
    createdAt: "2026-11-25T09:00:00Z",
    recordedBy: null,
    refundedAt: null,
    refundReason: null,
    refundedBy: null,
  };
  const db: AdminDb = {
    users: [user],
    payments: [failed],
    subscriptions: [],
    notes: [
      { id: "n1", userId: "u", body: "Will pay Friday", by: "Bupe S.", at: "2026-11-26T10:00:00Z" },
    ],
    activity: [
      {
        id: "a1",
        userId: "u",
        kind: "save",
        homeName: "Kabulonga shared house",
        detail: null,
        at: "2026-11-20T10:00:00Z",
      },
    ],
  };

  it("drops the year for dates this year", () => {
    expect(fmtShortDate("2026-11-02T09:00:00Z", NOW)).toBe("2 Nov");
    expect(fmtShortDate("2025-08-02T09:00:00Z", NOW)).toBe("2 Aug 2025");
  });
  it("picks the next action from the status", () => {
    expect(primaryAction("payment-failed")).toBe("give");
    expect(primaryAction("signed-up")).toBe("give");
    expect(primaryAction("expiring")).toBe("extend");
    expect(primaryAction("expired")).toBe("renew");
    expect(primaryAction("active")).toBeNull();
  });
  it("shows the plan they tried when the payment failed", () => {
    expect(userPlan(db, "u", userStatus(db, "u", NOW))).toEqual({
      plan: "assisted",
      amount: 399,
      currency: "ZMW",
      tried: true,
    });
  });
  it("merges payments, homes, notes and team changes newest first, without repeating notes", () => {
    const changes = [
      {
        id: "c1",
        at: "2026-11-27T10:00:00Z",
        summary: "Added a note",
        reason: null,
        by: "Bupe S.",
        action: "note",
        area: "users",
        entityId: "u",
      },
      {
        id: "c2",
        at: "2026-11-28T10:00:00Z",
        summary: "Added 7 days",
        reason: "Landlord didn't reply",
        by: "Bupe S.",
        action: "extend",
        area: "users",
        entityId: "u",
      },
      {
        id: "c3",
        at: "2026-11-28T11:00:00Z",
        summary: "Someone else",
        reason: null,
        by: "Bupe S.",
        action: "extend",
        area: "users",
        entityId: "other",
      },
    ];
    expect(userHistory(db, changes, "u").map((i) => i.id)).toEqual(["c2", "n1", "p1", "a1"]);
  });
  it("builds a WhatsApp link from any phone format", () => {
    expect(whatsappUrl("+260 971 234 501", "Hi there")).toBe(
      "https://wa.me/260971234501?text=Hi%20there",
    );
  });
  it("exports CSV with quoted fields", () => {
    const [head, row] = usersToCsv(db, ["u"]).split("\n");
    expect(head!.startsWith("Name,Phone,Email")).toBe(true);
    expect(row).toContain('"Poster, ""UNZA"""');
    expect(row).toContain("Payment failed");
  });
});
