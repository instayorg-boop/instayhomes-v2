import { describe, expect, it } from "vitest";
import { duplicateRoom } from "@/lib/admin-listings";

describe("duplicating room types", () => {
  it("copies room details and photos with fresh identities", () => {
    const original = {
      id: "room-1",
      name: "Twin room",
      price: 2500,
      description: "Two beds",
      deposit: 2000,
      available: 2,
      availableFrom: "2026-12-01",
      photos: [{ id: "photo-1", src: "https://example.com/room.jpg", alt: "Room" }],
    };

    const copy = duplicateRoom(original);

    expect(copy).toMatchObject({
      name: original.name,
      price: original.price,
      description: original.description,
      deposit: original.deposit,
      available: original.available,
      availableFrom: original.availableFrom,
      photos: [{ src: original.photos[0]!.src, alt: original.photos[0]!.alt }],
    });
    expect(copy.id).not.toBe(original.id);
    expect(copy.photos[0]!.id).not.toBe(original.photos[0]!.id);
    expect(copy.photos[0]).not.toBe(original.photos[0]);
  });
});
