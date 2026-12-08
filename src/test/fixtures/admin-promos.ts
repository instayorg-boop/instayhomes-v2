// Test-only fixture: made-up promo codes with the people who used them. The app ships with none of this.
import { plans, type PlanId } from "@/lib/plus";
import type { Promo, PromoUse } from "@/lib/admin-promos";

const sampleUse = (name: string, plan: PlanId, date: string, discount: number): PromoUse => {
  const p = plans.find((x) => x.id === plan)!;
  return {
    name,
    email: `${name.split(" ")[0]!.toLowerCase()}@mail.com`,
    plan,
    date,
    amount: Math.round(p.amount * (1 - discount)),
    currency: p.currency,
  };
};

export const samplePromos: Promo[] = [
  {
    code: "UNZA25",
    type: "percent",
    value: 25,
    plans: ["self-service", "assisted"],
    limit: 200,
    starts: "2026-10-01",
    ends: "2026-12-31",
    partner: "UNZA Students' Union",
    partnerId: "partner-unza-su",
    active: true,
    uses: [
      sampleUse("Chipo Mulenga", "self-service", "2026-11-02", 0.25),
      sampleUse("Bwalya Tembo", "assisted", "2026-11-05", 0.25),
      sampleUse("Mutale Zulu", "self-service", "2026-11-09", 0.25),
      sampleUse("Natasha Lungu", "self-service", "2026-11-16", 0.25),
      sampleUse("Kondwani Sakala", "assisted", "2026-11-21", 0.25),
    ],
  },
  {
    code: "MWILA10",
    type: "percent",
    value: 10,
    plans: ["self-service"],
    limit: null,
    starts: "2026-11-01",
    ends: "2027-01-31",
    partner: "Mwila (TikTok)",
    partnerId: "partner-mwila",
    active: true,
    uses: [
      sampleUse("Thandiwe Daka", "self-service", "2026-11-12", 0.1),
      sampleUse("Joseph Kapata", "self-service", "2026-11-18", 0.1),
      sampleUse("Esther Moyo", "self-service", "2026-11-24", 0.1),
    ],
  },
  {
    code: "ABROAD15",
    type: "percent",
    value: 15,
    plans: ["international"],
    limit: 50,
    starts: "2026-09-01",
    ends: "2026-11-30",
    partner: null,
    partnerId: null,
    active: true,
    uses: [sampleUse("Amara Okafor", "international", "2026-10-14", 0.15)],
  },
  {
    code: "WELCOME",
    type: "fixed",
    value: 50,
    plans: ["self-service", "assisted"],
    limit: 100,
    starts: "2026-06-01",
    ends: "2026-09-30",
    partner: null,
    partnerId: null,
    active: false,
    uses: [sampleUse("Lisa Mumba", "assisted", "2026-08-03", 50 / 399)],
  },
];
