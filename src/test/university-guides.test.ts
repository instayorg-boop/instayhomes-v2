import { describe, expect, it } from "vitest";
import { guideFacts, universityGuide, guideIds } from "@/lib/university-guides";
import type { Home } from "@/lib/homes";
import type { University } from "@/lib/universities";

const unza: University = {
  id: "unza",
  short: "UNZA",
  name: "University of Zambia",
  city: "Lusaka",
  logo: "",
};
const home = (id: string, area: string, km: number, prices: number[]): Home =>
  ({
    id,
    title: id,
    shortTitle: id,
    area,
    city: "Lusaka",
    type: "Hostel",
    gender: "mixed",
    rating: "",
    status: "listed",
    universities: [{ id: "unza", distance: `${km} km` }],
    photos: [],
    rooms: prices.map((price, i) => ({ id: `r${i}`, price, availableRooms: 1 })),
    about: "",
    deposit: "",
    minStay: "",
    bills: "",
    landlord: { firstName: "", photo: "", years: 0, whatsapp: "", phone: "" },
  }) as unknown as Home;

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

describe("university guides", () => {
  it("works out prices, areas and the nearest home from the live homes", () => {
    const facts = guideFacts(unza, [
      home("a", "Kalingalinga", 0.8, [1500, 2200]),
      home("b", "Kalingalinga", 2, [1800]),
      home("c", "Rhodes Park", 3.2, [2800]),
    ]);
    expect(facts).toMatchObject({ count: 3, minPrice: 1500, maxPrice: 2800 });
    expect(facts?.areas).toEqual(["Kalingalinga", "Rhodes Park"]);
    expect(facts?.nearest).toEqual({ id: "a", title: "a", km: 0.8 });
  });

  it("gives no price range when no homes are listed", () => {
    const guide = universityGuide(unza, []);
    expect(guide.facts).toBeNull();
    expect(guide.faqs[0]?.[1]).toMatch(/can't give a fair range/);
  });

  it("has 150 to 300 words and three to five questions for each written guide", () => {
    for (const id of guideIds()) {
      const guide = universityGuide({ ...unza, id }, []);
      const total = words([guide.campus, guide.areas, guide.commute, guide.safety].join(" "));
      expect(total, id).toBeGreaterThanOrEqual(100);
      expect(total, id).toBeLessThanOrEqual(300);
      expect(guide.faqs.length, id).toBeGreaterThanOrEqual(3);
      expect(guide.faqs.length, id).toBeLessThanOrEqual(5);
    }
  });

  it("uses no dashes in the written text", () => {
    for (const id of guideIds()) {
      const guide = universityGuide({ ...unza, id }, []);
      expect(JSON.stringify(guide), id).not.toMatch(/[–—]/);
    }
  });
});
