import { describe, expect, it } from "vitest";
import {
  buildRetrieveUrl,
  buildSuggestionsUrl,
  isPublicMapboxToken,
  matchLocalPlaces,
  MapboxSearchError,
  toPlaceSuggestions,
  toPlaces,
} from "@/lib/mapbox";

describe("Mapbox search errors", () => {
  it("searches Zambia for addresses and points of interest in one session", () => {
    const url = buildSuggestionsUrl("  University of Zambia  ", "pk.public-token", "session-1");

    expect(url.searchParams.get("q")).toBe("University of Zambia");
    expect(url.searchParams.get("country")).toBe("ZM");
    expect(url.searchParams.get("types")).toContain("poi");
    expect(url.searchParams.get("session_token")).toBe("session-1");
    expect(
      buildRetrieveUrl("poi-id", "pk.public-token", "session-1").searchParams.get("session_token"),
    ).toBe("session-1");
  });

  it("uses the full place name and address in a readable suggestion", () => {
    const [suggestion] = toPlaceSuggestions([
      {
        mapbox_id: "unza",
        name: "University of Zambia",
        full_address: "University of Zambia, Great East Road, Lusaka, Lusaka, Zambia",
        feature_type: "poi",
      },
    ]);

    expect(suggestion).toMatchObject({
      id: "unza",
      label: "University of Zambia, Great East Road, Lusaka, Zambia",
      featureType: "poi",
    });
  });

  it("finds saved campus places by university name even when Mapbox has no match", () => {
    const campus = {
      label: "University of Zambia, Great East Road, Lusaka, Zambia",
      area: "Great East Road",
      city: "Lusaka",
      lat: -15.3917,
      lng: 28.3365,
    };
    const savedCampuses = [{ place: campus, searchText: "UNZA" }];

    expect(matchLocalPlaces(" university ", savedCampuses)).toEqual([campus]);
    expect(matchLocalPlaces("University", [])).toEqual([]);
    expect(matchLocalPlaces("UNZA", savedCampuses)).toEqual([campus]);
  });

  it("removes repeated place names from suggestions", () => {
    const [place] = toPlaces([
      {
        geometry: { coordinates: [28.3, -15.4] },
        properties: {
          name: "Kalingalinga",
          full_address: "Lusaka, Lusaka, Zambia",
          context: { place: { name: "Lusaka" } },
        },
      },
    ]);

    expect(place?.label).toBe("Kalingalinga, Lusaka, Zambia");
  });

  it("uses a retrieved point of interest to set the label and map coordinates", () => {
    const [place] = toPlaces([
      {
        geometry: { coordinates: [28.3365, -15.3917] },
        properties: {
          name: "University of Zambia",
          full_address: "University of Zambia, Great East Road, Lusaka, Lusaka, Zambia",
          context: {
            neighborhood: { name: "Ridgeway" },
            place: { name: "Lusaka" },
          },
        },
      },
    ]);

    expect(place).toEqual({
      label: "University of Zambia, Great East Road, Lusaka, Zambia",
      area: "Ridgeway",
      city: "Lusaka",
      lat: -15.3917,
      lng: 28.3365,
    });
  });

  it("only exposes Mapbox public tokens to the browser", () => {
    expect(isPublicMapboxToken("pk.public-token")).toBe(true);
    expect(isPublicMapboxToken("sk.secret-token")).toBe(false);
    expect(isPublicMapboxToken("service-role-jwt")).toBe(false);
  });

  it("explains rejected tokens and rate limits without exposing token values", () => {
    expect(new MapboxSearchError(403).message).toContain("allowed website URLs");
    expect(new MapboxSearchError(429).message).toContain("rate-limited");
    expect(new MapboxSearchError(422).message).toContain("neighborhood or place name");
  });
});
