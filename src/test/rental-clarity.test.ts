import { describe, expect, it } from "vitest";
import {
  cardPriceBasis,
  contactPlan,
  homeDepositSummary,
  roomDeposit,
  roomPriceBasis,
  walkingMinutes,
} from "@/lib/rental-clarity";

describe("Rental clarity", () => {
  it("starts a landlord contact with the K199 Self-service pass", () => {
    expect(contactPlan().id).toBe("self-service");
    expect(contactPlan().amount).toBe(199);
    expect(contactPlan("invalid").id).toBe("self-service");
  });
  it("keeps an explicitly chosen assisted or international plan", () => {
    expect(contactPlan("assisted").amount).toBe(399);
    expect(contactPlan("international").currency).toBe("USD");
  });
  it("estimates walking at 4 km/h only for plain kilometre distances", () => {
    expect(walkingMinutes("1.8 km")).toBe(27);
    expect(walkingMinutes("0.1 km")).toBe(2);
    expect(walkingMinutes("12.5 km by minibus")).toBeNull();
    expect(walkingMinutes("")).toBeNull();
    expect(walkingMinutes("0 km")).toBeNull();
  });
  it("shows each room's own deposit, falling back to the home's", () => {
    expect(roomDeposit({ deposit: "month" }, "K300")).toBe("1 month's rent");
    expect(roomDeposit({ deposit: 1500 }, "K300")).toBe("K1,500");
    expect(roomDeposit({ deposit: 0 }, "K300")).toBe("No deposit");
    expect(roomDeposit({}, "K300")).toBe("K300");
    expect(homeDepositSummary([{ deposit: 500 }, {}], "K500")).toBe("K500");
    expect(homeDepositSummary([{ deposit: 500 }, {}], "K300")).toBe("Varies by room");
    expect(homeDepositSummary([], "K300")).toBe("K300");
  });
  it("distinguishes per-person shared prices from private-room prices", () => {
    expect(roomPriceBasis({ sharing: 2 })).toBe("per person / month");
    expect(roomPriceBasis({ sharing: 1 })).toBe("per month");
    expect(
      cardPriceBasis(
        [
          { price: 900, sharing: 2 },
          { price: 1500, sharing: 1 },
        ],
        900,
      ),
    ).toBe("Per person in a shared room / month");
    expect(cardPriceBasis(undefined, 900)).toBe("Room prices / month");
  });
});
