import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  isUniversityActive,
  setCampusActive,
  universityStatusLabel,
  useUniversityDb,
} from "@/lib/admin-universities";
import { setCampusActiveFn, universityDbKey } from "@/lib/db/universities";
import { universitiesFixture } from "./fixtures/universities";
import {
  toPublicUniversities,
  universityById,
  matchUniversities,
  universitiesWithListings,
} from "@/lib/universities";
import {
  countListingsByCampus,
  countListingsByUniversity,
  toCampus,
  uniqueId,
} from "@/lib/db/universities";

vi.mock("@/lib/db/universities", async (orig) => ({
  ...(await orig<typeof import("@/lib/db/universities")>()),
  setCampusActiveFn: vi.fn(),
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
      active: true,
      created_at: "x",
      updated_at: "y",
    });
    expect(c).toMatchObject({ universityId: "unza", lat: -15, active: true });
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
    expect(countListingsByUniversity(links, campuses, ["l1", "l2"])).toEqual({
      unza: 2,
      cbu: 1,
    });
    expect(countListingsByUniversity(links, campuses, ["l1"])).toEqual({ unza: 1, cbu: 1 });
  });

  it("builds public universities with a campus city fallback", () => {
    const list = toPublicUniversities({
      universities: [{ id: "x", short: "X", name: "X Uni", city: "", logo: "" }],
      campuses: [{ universityId: "x", city: "Ndola", active: true }],
      listingCounts: {},
    });
    expect(list).toEqual([
      { id: "x", short: "X", name: "X Uni", logo: "", city: "Ndola", listings: 0 },
    ]);
    expect(universityById("x", list)?.name).toBe("X Uni");
    expect(matchUniversities("ndola", list)).toHaveLength(1);
  });

  it("lists a university publicly only when a campus is active", () => {
    const base = { short: "S", city: "Lusaka", logo: "" };
    const list = toPublicUniversities({
      universities: [
        { ...base, id: "on", name: "On" },
        { ...base, id: "off", name: "Off" },
        { ...base, id: "none", name: "None" },
      ],
      campuses: [
        { universityId: "on", city: "A", active: true },
        { universityId: "on", city: "B", active: false },
        { universityId: "off", city: "C", active: false },
      ],
    });
    expect(list.map((u) => u.id)).toEqual(["on"]);
    expect(list[0]!.city).toBe("Lusaka");
  });

  it("only keeps homepage universities with live listings", () => {
    const list = [
      { id: "live", name: "Live", short: "L", city: "Lusaka", logo: "", listings: 2 },
      { id: "empty", name: "Empty", short: "E", city: "Ndola", logo: "", listings: 0 },
      { id: "more", name: "More", short: "M", city: "Kitwe", logo: "", listings: 9 },
    ];
    expect(universitiesWithListings(list).map((uni) => uni.id)).toEqual(["more", "live"]);
    expect(universitiesWithListings([])).toEqual([]);
  });

  it("derives university status from its campuses", () => {
    const campuses = [
      { universityId: "a", active: true },
      { universityId: "a", active: false },
      { universityId: "b", active: false },
    ];
    expect(isUniversityActive(campuses, "a")).toBe(true);
    expect(isUniversityActive({ universities: [], campuses: campuses as never }, "b")).toBe(false);
    expect(isUniversityActive(campuses, "missing")).toBe(false);
    expect(universityStatusLabel([{ active: true }, { active: true }, { active: false }])).toBe(
      "Active (2 of 3 campuses)",
    );
    expect(universityStatusLabel([{ active: false }])).toBe("Inactive");
  });

  it("toggles a campus optimistically and rolls back on failure", async () => {
    const client = new QueryClient();
    const campus = { ...universitiesFixture.campuses[0]!, active: false };
    const db = { universities: [], campuses: [campus] };
    client.setQueryData(universityDbKey, db);
    const Probe = () => (useUniversityDb(), null);
    renderToString(createElement(QueryClientProvider, { client }, createElement(Probe)));
    const read = () => client.getQueryData<typeof db>(universityDbKey)!.campuses[0]!.active;
    vi.mocked(setCampusActiveFn).mockImplementationOnce(async () => {
      expect(read()).toBe(true); // applied before the request resolves
      throw new Error("nope");
    });
    await expect(setCampusActive(campus.id, true)).rejects.toThrow("nope");
    expect(read()).toBe(false);
  });

  it("makes unique ids", () => {
    expect(uniqueId("a", ["a", "a-2"])).toBe("a-3");
  });
});

describe("countListingsByCampus", () => {
  it("counts live listings per campus, so one home near two campuses counts at each", () => {
    const links = [
      { campus_id: "unilus-silverest", listing_id: "l1" },
      { campus_id: "unilus-mass-media", listing_id: "l1" },
      { campus_id: "unilus-mass-media", listing_id: "l2" },
      { campus_id: "unilus-mass-media", listing_id: "draft" },
    ];
    expect(countListingsByCampus(links, ["l1", "l2"])).toEqual({
      "unilus-silverest": 1,
      "unilus-mass-media": 2,
    });
  });
});
