import { describe, expect, it } from "vitest";
import {
  errorText,
  providerReason,
  recordPaymentFailure,
  unverifiedUserId,
} from "../../supabase/functions/_shared/payment-failures";
import { mergeFailures } from "@/lib/db/admin-payments";
import { failureDetail, PaymentError } from "@/lib/payments";
import type { Payment } from "@/lib/admin-users";

const USER = "11111111-1111-4111-8111-111111111111";
const jwt = (claims: object) =>
  `x.${btoa(JSON.stringify(claims)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_")}.y`;

describe("payment failure helpers (edge function)", () => {
  it("reads the user id an expired token claims, without trusting anything else", () => {
    expect(unverifiedUserId(jwt({ sub: USER, exp: 1 }))).toBe(USER);
    expect(unverifiedUserId(jwt({ sub: "not-a-uuid" }))).toBeNull();
    expect(unverifiedUserId("garbage")).toBeNull();
    expect(unverifiedUserId("a.%%%.c")).toBeNull();
  });

  it("turns a provider error body into a readable reason with its HTTP status", () => {
    expect(providerReason(422, { message: "Invalid account number" })).toBe(
      "Invalid account number (HTTP 422)",
    );
    expect(providerReason(400, { errors: { AccountNumber: ["Must be 12 digits"] } })).toBe(
      "AccountNumber: Must be 12 digits (HTTP 400)",
    );
    expect(providerReason(502, null)).toBe("No message from the provider (HTTP 502)");
  });

  it("describes database errors and thrown errors", () => {
    expect(errorText(new Error("boom"))).toBe("boom");
    expect(errorText({ message: "duplicate key", code: "23505" })).toBe("duplicate key | 23505");
  });

  /** A stand-in for the Supabase client covering the calls recordPaymentFailure makes. */
  function fakeDb(recent: number, insertError: string | null = null) {
    const inserted: Record<string, unknown>[] = [];
    const filters: string[] = [];
    const query = {
      gte: () => query,
      eq: (col: string) => (filters.push(`eq:${col}`), query),
      is: (col: string) => (filters.push(`is:${col}`), query),
      then: (resolve: (v: { count: number }) => void) => resolve({ count: recent }),
    };
    return {
      inserted,
      filters,
      client: {
        from: () => ({
          select: () => query,
          insert: async (row: Record<string, unknown>) => {
            inserted.push(row);
            return { error: insertError ? { message: insertError } : null };
          },
        }),
      },
    };
  }

  it("saves a failure with what is known about the attempt", async () => {
    const db = fakeDb(0);
    await recordPaymentFailure(db.client as never, "validation", "Not a Zambian number.", 400, {
      userId: USER,
      plan: "self-service",
      phoneEntered: " +264 81 000 0000 ",
      amount: 199,
    });
    expect(db.inserted).toEqual([
      expect.objectContaining({
        user_id: USER,
        claimed_user_id: null,
        plan: "self-service",
        phone_entered: "+264 81 000 0000",
        amount: 199,
        stage: "validation",
        reason: "Not a Zambian number.",
        http_status: 400,
      }),
    ]);
    expect(db.filters).toContain("eq:user_id");
  });

  it("keeps an unverified id apart and limits anonymous floods", async () => {
    const ok = fakeDb(0);
    await recordPaymentFailure(ok.client as never, "auth", "Expired", 401, {
      claimedUserId: USER,
    });
    expect(ok.inserted[0]).toMatchObject({ user_id: null, claimed_user_id: USER });
    expect(ok.filters).toContain("is:user_id");

    const flooded = fakeDb(200);
    await recordPaymentFailure(flooded.client as never, "auth", "Expired", 401, {});
    expect(flooded.inserted).toHaveLength(0);
  });

  it("never throws, even when saving fails", async () => {
    const broken = {
      from: () => {
        throw new Error("down");
      },
    };
    await expect(
      recordPaymentFailure(broken as never, "unexpected", "x", 500, {}),
    ).resolves.toBeUndefined();
    const refused = fakeDb(0, "permission denied");
    await expect(
      recordPaymentFailure(refused.client as never, "unexpected", "x", 500, {}),
    ).resolves.toBeUndefined();
  });
});

describe("analytics reason (browser)", () => {
  it("keeps the server's words and status apart from the message students see", () => {
    const err = new PaymentError("Sign in to pay.", 401, "Invalid JWT (HTTP 401)");
    expect(err.message).toBe("Sign in to pay.");
    expect(failureDetail(err)).toBe("Invalid JWT (HTTP 401)");
    expect(failureDetail(new PaymentError("Nope", 400))).toBe("Nope (HTTP 400)");
    expect(failureDetail(new TypeError("Failed to fetch"))).toBe("TypeError: Failed to fetch");
  });
});

describe("admin Money in with saved failures", () => {
  const payment = (over: Partial<Payment>): Payment => ({
    id: "p1",
    userId: USER,
    plan: "self-service",
    amount: 199,
    currency: "ZMW",
    method: "airtel-money",
    channel: "online",
    status: "abandoned",
    failureReason: null,
    reference: "lipila-123",
    promoCode: null,
    createdAt: "2026-12-24T10:00:00Z",
    recordedBy: null,
    refundedAt: null,
    refundReason: null,
    refundedBy: null,
    ...over,
  });
  const failure = (over: Record<string, unknown>) => ({
    id: "f1",
    created_at: "2026-12-24T11:00:00Z",
    user_id: USER,
    claimed_user_id: null,
    plan: "self-service",
    method: "mobile-money",
    phone_entered: "+264813000000",
    amount: 199,
    promo_code: null,
    reference: null,
    reason: "The number isn't a Zambian MTN, Airtel or Zamtel mobile number.",
    ...over,
  });

  it("shows an attempt that never got a payment as a failed payment with its reason", () => {
    const merged = mergeFailures([], [failure({})], () => true, new Map());
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({
      id: "failure-f1",
      userId: USER,
      status: "failed",
      amount: 199,
      reference: null,
      failureReason:
        "The number isn't a Zambian MTN, Airtel or Zamtel mobile number. Number entered: +264813000000.",
    });
  });

  it("adds the reason to the payment it belongs to instead of a second row", () => {
    const p = payment({});
    const merged = mergeFailures(
      [p],
      [
        failure({
          reference: "LP-abc",
          phone_entered: "0971234567",
          reason: "No clear answer from Lipila (HTTP 502)",
        }),
      ],
      () => true,
      new Map([["LP-abc", "p1"]]),
    );
    expect(merged).toHaveLength(1);
    expect(merged[0]?.failureReason).toBe("No clear answer from Lipila (HTTP 502)");
  });

  it("never overwrites the provider's own reason, and skips rows for a hidden pending payment", () => {
    const p = payment({ status: "failed", failureReason: "Wrong PIN" });
    const merged = mergeFailures(
      [p],
      [failure({ reference: "LP-abc", reason: "x" }), failure({ id: "f2", reference: "LP-new" })],
      () => true,
      new Map([
        ["LP-abc", "p1"],
        ["LP-new", "p-hidden"],
      ]),
    );
    expect(merged.map((m) => m.failureReason)).toEqual(["Wrong PIN"]);
  });

  it("links an expired sign-in to the student only when that account exists", () => {
    const claimed = failure({ user_id: null, claimed_user_id: USER, reason: "Sign-in expired" });
    expect(mergeFailures([], [claimed], () => true, new Map())).toHaveLength(1);
    expect(mergeFailures([], [claimed], () => false, new Map())).toHaveLength(0);
    expect(
      mergeFailures([], [failure({ user_id: null, reason: "No sign-in" })], () => true, new Map()),
    ).toHaveLength(0);
  });
});
