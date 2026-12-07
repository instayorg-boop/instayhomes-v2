import { describe, expect, it } from "vitest";
import { promoByCode, promoStats, totalRooms, adminListings } from "@/lib/admin-sample";

describe("admin promo stats", () => {
  it("counts UNZA25 subscribers and revenue from its uses", () => {
    const s = promoStats(promoByCode("UNZA25")!);
    expect(s.subscribers).toBe(5);
    // 3 x K149 (K199 -25%) + 2 x K299 (K399 -25%)
    expect(s.revenueZMW).toBe(3 * 149 + 2 * 299);
  });
  it("totals a listing's rooms available across room types", () => {
    expect(totalRooms(adminListings[0]!)).toBe(6);
  });
});

import {
  generatePromoCode,
  promoDiscount,
  promos,
  promoStatus,
  validatePromo,
} from "@/lib/admin-sample";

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
    expect(promoStatus({ active: true, starts: "2026-10-01", ends: "2026-12-31" })).toBe("active");
    expect(promoStatus({ active: false, starts: "2026-10-01", ends: "2026-12-31" })).toBe("paused");
    expect(promoStatus({ active: true, starts: "2026-06-01", ends: "2026-09-30" })).toBe("ended");
    expect(promoStatus({ active: false, starts: "2026-06-01", ends: "2026-09-30" })).toBe("ended");
    expect(promoStatus({ active: true, starts: "2026-12-01", ends: "2026-12-31" })).toBe(
      "scheduled",
    );
    expect(promoStatus(promos.find((p) => p.code === "WELCOME")!)).toBe("ended");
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
