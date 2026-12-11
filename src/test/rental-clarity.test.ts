import { describe, expect, it } from "vitest";
import {
  cardPriceBasis,
  contactPlan,
  homeDepositSummary,
  parseKwachaAmount,
  roomDeposit,
  roomDepositAmount,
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
  it("estimates walking at 5 km/h only for plain kilometre distances", () => {
    expect(walkingMinutes("1.8 km")).toBe(22);
    expect(walkingMinutes("0.1 km")).toBe(1);
    expect(walkingMinutes("12.5 km by minibus")).toBeNull();
    expect(walkingMinutes("")).toBeNull();
    expect(walkingMinutes("0 km")).toBeNull();
  });
  it("shows each room's own deposit, falling back to the home's", () => {
    expect(roomDeposit({ deposit: "month" }, "K300")).toBe("1 month's rent");
    expect(roomDeposit({ deposit: 1500 }, "K300")).toBe("K1,500");
    expect(roomDeposit({ deposit: 0 }, "K300")).toBe("None");
    expect(roomDeposit({}, "K300")).toBe("K300");
    expect(homeDepositSummary([{ deposit: 500 }, {}], "K500")).toBe("K500");
    expect(homeDepositSummary([{ deposit: 500 }, {}], "K300")).toBe("Varies by room");
    expect(homeDepositSummary([], "K300")).toBe("K300");
  });
  it("extracts numeric kwacha deposits for currency conversion without changing descriptive deposits", () => {
    expect(parseKwachaAmount("K500")).toBe(500);
    expect(parseKwachaAmount(" K 1,500 ")).toBe(1500);
    expect(parseKwachaAmount("1 month's rent")).toBeNull();
    expect(roomDepositAmount({ deposit: 1500 }, "K500")).toBe(1500);
    expect(roomDepositAmount({}, "K500")).toBe(500);
    expect(roomDepositAmount({ deposit: "month" }, "K500")).toBeNull();
    expect(roomDepositAmount({ deposit: 0 }, "K500")).toBeNull();
  });
  it("labels room and listing card prices per bed per month", () => {
    expect(roomPriceBasis({ sharing: 2 })).toBe("per bed / month");
    expect(roomPriceBasis({ sharing: 1 })).toBe("per bed / month");
    expect(cardPriceBasis()).toBe("Per bed / month");
  });
});
