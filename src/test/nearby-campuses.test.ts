import { describe, expect, it } from "vitest";
import { autoLinkCampuses, NEARBY_KM } from "@/lib/admin-listings";

describe("nearby campus radius", () => {
  it("defaults to 5 km and leaves farther campuses unlinked", () => {
    const listing = { lat: -15.4, lng: 28.3, campuses: [] } as never;
    const near = { id: "near", lat: -15.4, lng: 28.34 };
    const outside = { id: "outside", lat: -15.4, lng: 28.36 };

    expect(NEARBY_KM).toBe(5);
    expect(
      autoLinkCampuses(listing, [outside, near] as never).campuses.map((c) => c.campusId),
    ).toEqual(["near"]);
  });
});
