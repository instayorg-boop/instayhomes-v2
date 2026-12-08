import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { setUniversityActive, useUniversityDb } from "@/lib/admin-universities";
import { setUniversityActiveFn, universityDbKey } from "@/lib/db/universities";
import { universityList } from "./fixtures/universities";
import { toPublicUniversities, universityById, matchUniversities } from "@/lib/universities";
import { countListingsByUniversity, toCampus, uniqueId } from "@/lib/db/universities";

vi.mock("@/lib/db/universities", async (orig) => ({
  ...(await orig<typeof import("@/lib/db/universities")>()),
  setUniversityActiveFn: vi.fn(),
}));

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
      universities: [{ id: "x", short: "X", name: "X Uni", city: "", logo: "", active: true }],
      campuses: [{ universityId: "x", city: "Ndola" }],
      listingCounts: {},
    });
    expect(list).toEqual([
      { id: "x", short: "X", name: "X Uni", logo: "", city: "Ndola", listings: 0 },
    ]);
    expect(universityById("x", list)?.name).toBe("X Uni");
    expect(matchUniversities("ndola", list)).toHaveLength(1);
  });

  it("lists only active universities publicly", () => {
    const base = { short: "S", city: "Lusaka", logo: "" };
    const list = toPublicUniversities({
      universities: [
        { ...base, id: "on", name: "On", active: true },
        { ...base, id: "off", name: "Off", active: false },
      ],
      campuses: [],
    });
    expect(list.map((u) => u.id)).toEqual(["on"]);
    expect(
      toPublicUniversities({
        universities: [{ ...base, id: "off", name: "Off", active: false }],
        campuses: [],
      }),
    ).toEqual([]);
  });

  it("toggles active optimistically and rolls back on failure", async () => {
    const client = new QueryClient();
    const db = { universities: [{ ...universityList[0]!, active: false }], campuses: [] };
    client.setQueryData(universityDbKey, db);
    const Probe = () => (useUniversityDb(), null);
    renderToString(createElement(QueryClientProvider, { client }, createElement(Probe)));
    const id = db.universities[0]!.id;
    const read = () => client.getQueryData<typeof db>(universityDbKey)!.universities[0]!.active;
    vi.mocked(setUniversityActiveFn).mockImplementationOnce(async () => {
      expect(read()).toBe(true); // applied before the request resolves
      throw new Error("nope");
    });
    await expect(setUniversityActive(id, true)).rejects.toThrow("nope");
    expect(read()).toBe(false);
  });

  it("makes unique ids", () => {
    expect(uniqueId("a", ["a", "a-2"])).toBe("a-3");
  });
});
