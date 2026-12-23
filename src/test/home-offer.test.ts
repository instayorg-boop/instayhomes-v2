import { describe, expect, it } from "vitest";
import { canRemind, offerHeadline } from "@/components/home-offer";
import type { Home, Room } from "@/lib/homes";

const room = (id: string, availableRooms: number) => ({ id, availableRooms }) as Room;
const home = (...counts: number[]) =>
  ({ rooms: counts.map((n, i) => room(`r${i}`, n)) }) as unknown as Home;
const december = new Date(2026, 11, 23);
const january = new Date(2027, 0, 10);

describe("bed space headline", () => {
  it("states the real beds left", () => {
    expect(offerHeadline(home(3, 0, 4, 2), null, december)).toMatch(/^9 bed spaces left/);
    expect(offerHeadline(home(1), null, december)).toMatch(/^Only 1 bed space left/);
  });
  it("points a full room to the other beds", () => {
    const h = home(3, 0);
    expect(offerHeadline(h, h.rooms[1]!, december)).toBe(
      "This room is full, but 3 bed spaces are left here",
    );
  });
  it("offers a reminder until 14 January", () => {
    expect(canRemind(december)).toBe(true);
    expect(canRemind(new Date(2027, 0, 14))).toBe(true);
    expect(canRemind(new Date(2027, 0, 15))).toBe(false);
  });
  it("never claims scarcity when there are plenty of beds", () => {
    expect(offerHeadline(home(60), null, december)).toBe("Choose your bed space before January");
    expect(offerHeadline(home(60), null, january)).toBe("Message the landlord early");
  });
});
