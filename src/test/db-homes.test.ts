import { describe, expect, it } from "vitest";
import { nearestCampusUniversities } from "@/lib/db/homes";

describe("nearestCampusUniversities", () => {
  it("uses the nearest active campus per university and keeps its name with the distance", () => {
    expect(
      nearestCampusUniversities([
        {
          distance_km: 2.4,
          campuses: { name: "Main Campus", university_id: "uol", active: true },
        },
        {
          distance_km: 1.5,
          campuses: { name: "Ridgeway Campus", university_id: "uol", active: true },
        },
        {
          distance_km: 0.8,
          campuses: { name: "Riverside", university_id: "cbu", active: true },
        },
        {
          distance_km: 0.2,
          campuses: { name: "Inactive", university_id: "uol", active: false },
        },
      ]),
    ).toEqual([
      { id: "cbu", campusName: "Riverside", distance: "0.8 km" },
      { id: "uol", campusName: "Ridgeway Campus", distance: "1.5 km" },
    ]);
  });
});
