import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PlaceSearch } from "@/components/place-search";
import type { Place } from "@/lib/mapbox";

describe("PlaceSearch saved campus results", () => {
  it("selects a matching local campus and returns its coordinates", () => {
    const place: Place = {
      label: "University of Zambia, Great East Road, Lusaka, Zambia",
      area: "Great East Road",
      city: "Lusaka",
      lat: -15.3917,
      lng: 28.3365,
    };
    const onPick = vi.fn();

    render(
      <PlaceSearch
        label="Location"
        onPick={onPick}
        localPlaces={[{ place, searchText: "UNZA" }]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Location: open location search" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Search for a place" }), {
      target: { value: "University" },
    });
    fireEvent.click(screen.getByRole("button", { name: place.label }));

    expect(onPick).toHaveBeenCalledWith(place);
  });
});
