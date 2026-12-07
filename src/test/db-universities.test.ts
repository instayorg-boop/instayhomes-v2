import { describe, expect, it } from "vitest";
import { toPublicUniversities, universityById, matchUniversities } from "@/lib/universities";
import { countListingsByUniversity, toCampus, uniqueId } from "@/lib/db/universities";

describe("universities from the database", () => {
  it("maps campus rows and counts a listing once per university", () => {
    const c = toCampus({
      id: "unza-a",
      university_id: "unza",
      name: "A",
      city: "Lusaka",
      lat: -15,
      lng: 28,
      created_at: "x",
      updated_at: "y",
    });
    expect(c).toMatchObject({ universityId: "unza", lat: -15 });
    const campuses = [
      { id: "unza-a", universityId: "unza" },
      { id: "unza-b", universityId: "unza" },
      { id: "cbu-a", universityId: "cbu" },
    ];
    const links = [
      { campus_id: "unza-a", listing_id: "l1" },
      { campus_id: "unza-b", listing_id: "l1" },
      { campus_id: "unza-b", listing_id: "l2" },
      { campus_id: "cbu-a", listing_id: "l1" },
    ];
    expect(countListingsByUniversity(links, campuses)).toEqual({ unza: 2, cbu: 1 });
  });

  it("builds public universities with a campus city fallback", () => {
    const list = toPublicUniversities({
      universities: [{ id: "x", short: "X", name: "X Uni", city: "", logo: "" }],
      campuses: [{ universityId: "x", city: "Ndola" }],
      listingCounts: {},
    });
    expect(list).toEqual([
      { id: "x", short: "X", name: "X Uni", logo: "", city: "Ndola", listings: 0 },
    ]);
    expect(universityById("x", list)?.name).toBe("X Uni");
    expect(matchUniversities("ndola", list)).toHaveLength(1);
  });

  it("makes unique ids", () => {
    expect(uniqueId("a", ["a", "a-2"])).toBe("a-3");
  });
});
