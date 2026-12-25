import { describe, expect, it } from "vitest";
import { homeCard } from "@/lib/homes";
import { applyFilters, readFilters } from "@/lib/search-filters";
import { fixtureHome } from "./fixtures/homes";

describe("room type filters", () => {
  it("offers and matches each sharing count through six", () => {
    const card = {
      ...homeCard(fixtureHome),
      rooms: [
        { sharing: 1, price: 2000, title: "Shared room for 2" },
        { sharing: 4, price: 1400, title: "4 sharing" },
        { sharing: 5, price: 1100, title: "5 sharing" },
        { sharing: 6, price: 900, title: "6 sharing" },
        { sharing: 2, price: 1700, title: "Private room" },
      ],
    };

    expect(applyFilters([card], readFilters({ rooms: "2" }))[0]?.price).toBe(2000);
    expect(applyFilters([card], readFilters({ rooms: "4" }))[0]?.price).toBe(1400);
    expect(applyFilters([card], readFilters({ rooms: "5" }))[0]?.price).toBe(1100);
    expect(applyFilters([card], readFilters({ rooms: "6" }))[0]?.price).toBe(900);
    expect(readFilters({ rooms: "1,2,3,4,5,6" }).rooms).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(applyFilters([card], readFilters({ rooms: "1" }))[0]?.price).toBe(1700);
  });

  it("doesn't count a self-contained room with no number as a single room", () => {
    const card = {
      ...homeCard(fixtureHome),
      rooms: [
        { sharing: 1, price: 2700, title: "Self-Contained Room" },
        { sharing: 1, price: 2500, title: "Ordinary Sharing Room" },
      ],
    };

    expect(applyFilters([card], readFilters({ rooms: "1" }))).toEqual([]);
    expect(applyFilters([card], readFilters({ max: 2600 }))[0]?.price).toBe(2500);
    const single = {
      ...card,
      rooms: [{ sharing: 1, price: 3000, title: "Single Self-Contained Room" }],
    };
    expect(applyFilters([single], readFilters({ rooms: "1" }))[0]?.price).toBe(3000);
  });
});
