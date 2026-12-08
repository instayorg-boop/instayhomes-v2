import { describe, expect, it } from "vitest";
import { searchStory } from "@/lib/guides";
import { guides, publicGuides } from "@/lib/guides-content";
import {
  currentDefaultHome,
  homeById,
  homesNear,
  searchHomes,
  seedCatalogForTests,
  similarHomes,
} from "@/lib/homes";
import { matchUniversities, seedUniversitiesForTests, universityById } from "@/lib/universities";
import { fixtureHome, fixtureHomes } from "./fixtures/homes";
import { publicUniversitiesFixture } from "./fixtures/public-universities";

describe("nothing ships as demo data", () => {
  it("starts with no homes", () => {
    seedCatalogForTests([]);
    expect(currentDefaultHome()).toBeNull();
    expect(searchHomes("")).toEqual([]);
    expect(homeById("kalundu-house")).toBeNull();
    expect(homesNear("unza")).toEqual([]);
  });

  it("starts with no universities", () => {
    seedUniversitiesForTests([]);
    expect(universityById("unza")).toBeNull();
    expect(matchUniversities("")).toEqual([]);
  });

  it("has no written articles: the blog is only published posts", () => {
    expect(guides).toEqual([]);
    expect(publicGuides(null)).toEqual([]);
    expect(publicGuides([])).toEqual([]);
  });

  it("links no articles or universities under search results without universities", () => {
    expect(searchStory(null).columns).toEqual([]);
    expect(searchStory(null, publicUniversitiesFixture).columns[0]?.links).toHaveLength(3);
  });
});

describe("the catalog with seeded fixture homes", () => {
  it("searches, finds nearby homes and similar homes from the fixtures", () => {
    seedCatalogForTests(fixtureHomes);
    seedUniversitiesForTests(publicUniversitiesFixture);
    expect(currentDefaultHome()?.id).toBe(fixtureHome.id);
    expect(homesNear("unza").map((h) => h.id)).toEqual([fixtureHome.id]);
    expect(searchHomes("fixture university of zambia").map((h) => h.id)).toEqual([fixtureHome.id]);
    expect(searchHomes("kitwe").map((h) => h.id)).toEqual(["fixture-hostel"]);
    // The removed home is never listed or suggested.
    expect(similarHomes(fixtureHome).map((h) => h.id)).toEqual(["fixture-hostel"]);
    seedCatalogForTests([]);
    seedUniversitiesForTests([]);
  });
});
