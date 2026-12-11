import { describe, expect, it } from "vitest";
import { initials } from "@/lib/initials";

describe("initials", () => {
  it("takes the first and last word of the name", () => {
    expect(initials("John Doe")).toBe("JD");
    expect(initials("Mary Anne Banda")).toBe("MB");
    expect(initials("  chanda   mwila ")).toBe("CM");
  });

  it("uses one letter for a single name", () => {
    expect(initials("Chanda")).toBe("C");
  });

  it("falls back to the email when there's no name", () => {
    expect(initials("", "john.doe@example.com")).toBe("JD");
    expect(initials("   ", "chanda99@example.com")).toBe("C");
    expect(initials(null, "mary_banda@example.com")).toBe("MB");
  });

  it("shows a question mark when there's nothing to go on", () => {
    expect(initials("")).toBe("?");
    expect(initials(undefined, "")).toBe("?");
  });

  it("handles letters outside plain ASCII", () => {
    expect(initials("Émile Zola")).toBe("ÉZ");
  });
});
