import { describe, expect, it } from "vitest";
import { roomToRow } from "@/lib/db/listings";

describe("Listing room persistence", () => {
  const room = {
    id: "single",
    name: "Single room",
    price: 1800,
    available: 2,
    availableFrom: "",
    photos: [],
  };

  it("saves a trimmed room description", () => {
    expect(
      roomToRow("listing-1", { ...room, description: "  Private ensuite  " }, 0).description,
    ).toBe("Private ensuite");
  });

  it("defaults a missing room description to empty text", () => {
    expect(roomToRow("listing-1", room, 0).description).toBe("");
  });
});
