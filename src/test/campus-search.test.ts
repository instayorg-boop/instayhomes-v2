import { afterEach, describe, expect, it } from "vitest";
import { campusesNear, homesNear, seedCatalogForTests } from "@/lib/homes";
import { fixtureHome } from "./fixtures/homes";

afterEach(() => seedCatalogForTests([]));

describe("campus search", () => {
  it("offers linked campuses and filters/sorts homes by the chosen campus", () => {
    seedCatalogForTests([
      {
        ...fixtureHome,
        id: "farther-house",
        universities: [{ id: "unza", distance: "1.2 km", campusName: "Ridgeway" }],
        campuses: [
          { id: "unza-ridgeway", universityId: "unza", name: "Ridgeway", distance: "4 km" },
          {
            id: "unza-great-east",
            universityId: "unza",
            name: "Great East Road",
            distance: "0.8 km",
          },
        ],
      },
      {
        ...fixtureHome,
        id: "nearer-house",
        universities: [{ id: "unza", distance: "1.5 km", campusName: "Great East Road" }],
        campuses: [
          { id: "unza-ridgeway", universityId: "unza", name: "Ridgeway", distance: "1.1 km" },
          {
            id: "unza-great-east",
            universityId: "unza",
            name: "Great East Road",
            distance: "2.5 km",
          },
        ],
      },
    ]);

    expect(campusesNear("unza")).toEqual([
      { id: "unza-great-east", name: "Great East Road" },
      { id: "unza-ridgeway", name: "Ridgeway" },
    ]);
    expect(homesNear("unza", "unza-ridgeway").map((home) => home.id)).toEqual([
      "nearer-house",
      "farther-house",
    ]);
    expect(homesNear("unza", "unza-great-east").map((home) => home.id)).toEqual([
      "farther-house",
      "nearer-house",
    ]);
  });
});
