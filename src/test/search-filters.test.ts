import { describe, expect, it } from "vitest";
import { homeCard } from "@/lib/homes";
import { applyFilters, readFilters } from "@/lib/search-filters";
import { fixtureHome } from "./fixtures/homes";

describe("room type filters", () => {
  it("uses explicit occupancy in room titles, including 4+ titles up to six", () => {
    const card = {
      ...homeCard(fixtureHome),
      rooms: [
        { sharing: 1, price: 2000, title: "Shared room for 2" },
        { sharing: 1, price: 900, title: "6 sharing" },
        { sharing: 2, price: 1700, title: "Private room" },
      ],
    };

    expect(applyFilters([card], readFilters({ rooms: "2" }))[0]?.price).toBe(2000);
    expect(applyFilters([card], readFilters({ rooms: "4" }))[0]?.price).toBe(900);
    expect(applyFilters([card], readFilters({ rooms: "1" }))[0]?.price).toBe(1700);
  });
});
