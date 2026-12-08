import { describe, expect, it } from "vitest";
import {
  generatePromoCode,
  promoDiscount,
  promoStats,
  promoStatus,
  validatePromo,
} from "@/lib/admin-promos";
import { samplePromos as promos } from "./fixtures/admin-promos";

describe("admin promo stats", () => {
  it("counts UNZA25 subscribers and revenue from its uses", () => {
    const s = promoStats(promos.find((p) => p.code === "UNZA25")!);
    expect(s.subscribers).toBe(5);
    // 3 x K149 (K199 -25%) + 2 x K299 (K399 -25%)
    expect(s.revenueZMW).toBe(3 * 149 + 2 * 299);
  });
  it("is zero for a code nobody has used", () => {
    expect(promoStats({ ...promos[0]!, uses: [] })).toEqual({
      subscribers: 0,
      revenueZMW: 0,
      revenueUSD: 0,
    });
  });
});

describe("promo code helpers", () => {
  const base = {
    code: "NEW10",
    type: "percent" as const,
    value: 10,
    plans: ["self-service" as const],
    limit: null,
    starts: "2026-12-01",
    ends: "2026-12-31",
  };

  it("works out live, paused, ended and starts-later", () => {
    const at = (active: boolean, starts: string, ends: string) =>
      promoStatus({ active, starts, ends }, "2026-11-29");
    expect(at(true, "2026-10-01", "2026-12-31")).toBe("active");
    expect(at(false, "2026-10-01", "2026-12-31")).toBe("paused");
    expect(at(true, "2026-06-01", "2026-09-30")).toBe("ended");
    expect(at(false, "2026-06-01", "2026-09-30")).toBe("ended");
    expect(at(true, "2026-12-01", "2026-12-31")).toBe("scheduled");
    expect(
      promoStatus(
        promos.find((p) => p.code === "WELCOME")!,
        "2026-11-29",
      ),
    ).toBe("ended");
  });

  it("labels the discount", () => {
    expect(promoDiscount({ type: "percent", value: 25 })).toBe("25% off");
    expect(promoDiscount({ type: "fixed", value: 50 })).toBe("K50 off");
  });

  it("makes six-character codes without look-alike letters", () => {
    const code = generatePromoCode();
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });

  it("checks a new code before it's created", () => {
    expect(validatePromo(promos, base)).toBeNull();
    expect(validatePromo(promos, { ...base, code: "UNZA25" })).toMatch(/already taken/);
    expect(validatePromo(promos, { ...base, code: "a b" })).toMatch(/capital letters/);
    expect(validatePromo(promos, { ...base, value: 120 })).toMatch(/100%/);
    expect(validatePromo(promos, { ...base, type: "fixed", value: 120 })).toBeNull();
    expect(validatePromo(promos, { ...base, plans: [] })).toMatch(/at least one plan/);
    expect(validatePromo(promos, { ...base, limit: 0 })).toMatch(/whole number/);
    expect(validatePromo(promos, { ...base, ends: "2026-11-01" })).toMatch(/before the start/);
  });
});
