import { describe, expect, it } from "vitest";
import { accessBenefits } from "@/lib/access-benefits";

describe("Access includes viewings without extra charges", () => {
  it("charges zero for in-person viewings after access is paid", () => {
    expect(accessBenefits.viewingFee).toBe(0);
  });
  it("adds no agent fee", () => {
    expect(accessBenefits.agentFee).toBe(0);
  });
});
