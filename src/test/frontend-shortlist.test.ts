import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { removeSaved, toggleSaved, useSavedIds } from "@/lib/activity";
import { homeCard } from "@/lib/homes";
import { fixtureHomes as homes } from "./fixtures/homes";
import { applyFilters, readFilters } from "@/lib/search-filters";

beforeEach(() => window.localStorage.clear());

describe("Shared shortlist", () => {
  it("keeps both page readers in sync when a home is saved and removed", () => {
    const first = renderHook(() => useSavedIds());
    const second = renderHook(() => useSavedIds());
    act(() => toggleSaved("kalundu-house"));
    expect(first.result.current).toEqual(["kalundu-house"]);
    expect(second.result.current).toEqual(["kalundu-house"]);
    act(() => removeSaved("kalundu-house"));
    expect(first.result.current).toEqual([]);
    expect(second.result.current).toEqual([]);
  });

  it("does not duplicate a saved home when toggled on again", () => {
    const reader = renderHook(() => useSavedIds());
    act(() => {
      toggleSaved("kalundu-house");
      toggleSaved("kalundu-house");
      toggleSaved("kalundu-house");
    });
    expect(reader.result.current).toEqual(["kalundu-house"]);
  });
});

describe("Search recovery", () => {
  it("returns the actual homes after a price filter with no matches is reset", () => {
    const cards = homes.filter((home) => home.status === "listed").map(homeCard);
    expect(cards.length).toBeGreaterThan(0);
    expect(applyFilters(cards, readFilters({ max: 1 }))).toEqual([]);
    expect(applyFilters(cards, readFilters({})).map((card) => card.id)).toEqual(
      cards.map((card) => card.id),
    );
  });
});
