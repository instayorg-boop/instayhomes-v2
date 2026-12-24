import { describe, expect, it, vi } from "vitest";
import { grantManualAccess, type GrantManualAccessInput } from "@/lib/db/admin-payments";

const USER = "11111111-1111-4111-8111-111111111111";

type Row = Record<string, unknown>;

/** A tiny in-memory stand-in for the Supabase client, covering only what grantManualAccess uses. */
function fakeDb(opts: {
  profile?: Row | null;
  email?: string | null;
  insertFails?: boolean;
  confirm?: "ok" | "false" | "error";
  moveFails?: boolean;
  existingEndsAt?: string;
}) {
  const payments: Row[] = [];
  const subscriptions: Row[] = [];
  const rpcCalls: { fn: string; args: Row }[] = [];
  if (opts.existingEndsAt)
    subscriptions.push({ id: "old", payment_id: "old-pay", ends_at: opts.existingEndsAt });

  const from = (table: string) => {
    const filters: [string, unknown][] = [];
    let pendingInsert: Row | null = null;
    let pendingUpdate: Row | null = null;
    const rows = () => (table === "payments" ? payments : subscriptions);
    const match = () => rows().filter((r) => filters.every(([k, v]) => r[k] === v));
    const q = {
      select: () => q,
      eq: (k: string, v: unknown) => {
        filters.push([k, v]);
        if (pendingUpdate) {
          if (opts.moveFails) return Promise.resolve({ error: { message: "update failed" } });
          match().forEach((r) => Object.assign(r, pendingUpdate));
          return Promise.resolve({ error: null });
        }
        return q;
      },
      insert: (row: Row) => {
        pendingInsert = row;
        return q;
      },
      update: (row: Row) => {
        pendingUpdate = row;
        return q;
      },
      maybeSingle: async () => {
        if (table === "profiles") return { data: opts.profile ?? null, error: null };
        return { data: match()[0] ?? null, error: null };
      },
      single: async () => {
        if (pendingInsert) {
          if (opts.insertFails) return { data: null, error: { message: "insert failed" } };
          const row = { id: `pay-${payments.length + 1}`, ...pendingInsert };
          payments.push(row);
          return { data: row, error: null };
        }
        const found = match()[0];
        return found ? { data: found, error: null } : { data: null, error: { message: "none" } };
      },
    };
    return q;
  };

  const sb = {
    from,
    auth: {
      admin: {
        getUserById: async () => ({
          data: { user: opts.email ? { email: opts.email } : null },
          error: null,
        }),
      },
    },
    rpc: async (fn: string, args: Row) => {
      rpcCalls.push({ fn, args });
      const pay = payments.find((p) => p.reference === args.p_reference)!;
      if (fn === "fail_payment") {
        if (pay.status === "pending") pay.status = "failed";
        return { data: null, error: null };
      }
      if (opts.confirm === "error") return { data: null, error: { message: "rpc failed" } };
      if (opts.confirm === "false") return { data: false, error: null };
      // Same rule as public.confirm_payment: start now, or when their current access ends.
      pay.status = "succeeded";
      const latest = Math.max(
        Date.now(),
        ...subscriptions.map((s) => Date.parse(String(s.ends_at))),
      );
      subscriptions.push({
        id: `sub-${subscriptions.length + 1}`,
        payment_id: pay.id,
        user_id: pay.user_id,
        plan: pay.plan,
        starts_at: new Date(latest).toISOString(),
        ends_at: new Date(latest + 30 * 86_400_000).toISOString(),
      });
      return { data: true, error: null };
    },
  };
  return { sb, payments, subscriptions, rpcCalls };
}

const today = new Date().toISOString().slice(0, 10);
const input = (over: Partial<GrantManualAccessInput> = {}): GrantManualAccessInput => ({
  userId: USER,
  plan: "self-service",
  amount: 199,
  currency: "ZMW",
  method: "airtel-money",
  reference: " AB123 ",
  startsAt: today,
  note: "Paid on WhatsApp",
  summary: "Gave Self-service access",
  ...over,
});

describe("give access manually", () => {
  it("saves a succeeded manual payment and 30 days of access, then logs it", async () => {
    const { sb, payments, subscriptions } = fakeDb({ profile: { name: "Emma" }, email: "e@x.com" });
    const audit = vi.fn(async () => {});
    const result = await grantManualAccess(sb, input(), audit);

    expect(result.ok).toBe(true);
    expect(payments).toHaveLength(1);
    expect(payments[0]).toMatchObject({
      user_id: USER,
      plan: "self-service",
      amount: 199,
      method: "manual-airtel-money",
      operator: "airtel",
      email: "e@x.com",
      provider_reference: "AB123",
      status: "succeeded",
    });
    expect(String(payments[0].reference)).toMatch(/^MANUAL-/);
    expect(subscriptions).toHaveLength(1);
    const days =
      (Date.parse(String(subscriptions[0].ends_at)) -
        Date.parse(String(subscriptions[0].starts_at))) /
      86_400_000;
    expect(days).toBe(30);
    expect(audit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "give-access",
        entityLabel: "Emma",
        reason: "Paid on WhatsApp",
      }),
    );
  });

  it("stacks new access after the access they still have", async () => {
    const ends = new Date(Date.now() + 10 * 86_400_000).toISOString();
    const { sb } = fakeDb({ profile: { name: "Emma" }, email: "e@x.com", existingEndsAt: ends });
    const result = await grantManualAccess(sb, input(), async () => {});
    expect(result.ok && result.startsAt).toBe(ends);
  });

  it("moves the access to a later start day the team picked", async () => {
    const later = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
    const { sb, subscriptions } = fakeDb({ profile: { name: "Emma" }, email: "e@x.com" });
    const result = await grantManualAccess(sb, input({ startsAt: later }), async () => {});
    expect(result.ok).toBe(true);
    expect(subscriptions[0].starts_at).toBe(new Date(`${later}T00:00:00+02:00`).toISOString());
  });

  it("gives access from today with a warning if the later start day can't be saved", async () => {
    const later = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
    const { sb } = fakeDb({ profile: { name: "Emma" }, email: "e@x.com", moveFails: true });
    const result = await grantManualAccess(sb, input({ startsAt: later }), async () => {});
    expect(result.ok && result.warning).toMatch(/from today/);
  });

  it("returns an error and logs nothing when the payment can't be saved", async () => {
    const { sb, subscriptions } = fakeDb({
      profile: { name: "Emma" },
      email: "e@x.com",
      insertFails: true,
    });
    const audit = vi.fn(async () => {});
    const result = await grantManualAccess(sb, input(), audit);
    expect(result.ok).toBe(false);
    expect(subscriptions).toHaveLength(0);
    expect(audit).not.toHaveBeenCalled();
  });

  it.each(["error", "false"] as const)(
    "marks the payment failed and logs nothing when access isn't granted (%s)",
    async (confirm) => {
      const { sb, payments, subscriptions, rpcCalls } = fakeDb({
        profile: { name: "Emma" },
        email: "e@x.com",
        confirm,
      });
      const audit = vi.fn(async () => {});
      const result = await grantManualAccess(sb, input(), audit);
      expect(result.ok).toBe(false);
      expect(payments[0].status).toBe("failed");
      expect(subscriptions).toHaveLength(0);
      expect(rpcCalls.map((c) => c.fn)).toEqual(["confirm_payment", "fail_payment"]);
      expect(audit).not.toHaveBeenCalled();
    },
  );

  it("refuses when the person or their email can't be found", async () => {
    const audit = vi.fn(async () => {});
    const noProfile = await grantManualAccess(fakeDb({ email: "e@x.com" }).sb, input(), audit);
    expect(noProfile).toEqual({ ok: false, error: "We couldn't find this person." });
    const noEmail = fakeDb({ profile: { name: "Emma" }, email: null });
    expect((await grantManualAccess(noEmail.sb, input(), audit)).ok).toBe(false);
    expect(noEmail.payments).toHaveLength(0);
    expect(audit).not.toHaveBeenCalled();
  });

  it("still succeeds if only the activity log entry fails", async () => {
    const { sb } = fakeDb({ profile: { name: "Emma" }, email: "e@x.com" });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await grantManualAccess(sb, input(), async () => {
      throw new Error("log down");
    });
    expect(result.ok).toBe(true);
    spy.mockRestore();
  });
});
