import { describe, expect, it } from "vitest";
import {
  describeSignInError,
  joinName,
  nameFromEmail,
  needsName,
  secondsFromMessage,
  splitName,
  toSignedInUser,
} from "@/lib/signin";

describe("describeSignInError", () => {
  it("returns null without a message", () => {
    expect(describeSignInError(null, "verify")).toBeNull();
  });
  it("explains rate limits and reads the wait", () => {
    const e = describeSignInError(
      "For security purposes, you can only request this after 46 seconds.",
      "send",
    );
    expect(e?.kind).toBe("rate");
    expect(e?.waitSeconds).toBe(46);
    expect(describeSignInError("email rate limit exceeded", "send")?.waitSeconds).toBe(60);
  });
  it("treats a bad or expired code as a code problem", () => {
    expect(describeSignInError("Token has expired or is invalid", "verify")?.kind).toBe("code");
  });
  it("detects network failures and falls back", () => {
    expect(describeSignInError("Failed to fetch", "send")?.kind).toBe("network");
    expect(describeSignInError("boom", "send")?.kind).toBe("other");
  });
});

describe("secondsFromMessage", () => {
  it("parses seconds", () => {
    expect(secondsFromMessage("after 12 seconds")).toBe(12);
    expect(secondsFromMessage("nope")).toBeNull();
  });
});

describe("names", () => {
  it("splits and joins", () => {
    expect(splitName("  Mwila  Chanda Banda ")).toEqual({ first: "Mwila", last: "Chanda Banda" });
    expect(splitName("")).toEqual({ first: "", last: "" });
    expect(joinName(" Mwila ", " Banda ")).toBe("Mwila Banda");
    expect(joinName("Mwila", "")).toBe("Mwila");
  });
  it("needsName is true for a missing or blank name", () => {
    expect(needsName(null)).toBe(true);
    expect(needsName({ name: "  " })).toBe(true);
    expect(needsName({ name: "Mwila" })).toBe(false);
  });
  it("nameFromEmail makes a display fallback", () => {
    expect(nameFromEmail("mwila.banda@example.com")).toBe("Mwila Banda");
    expect(nameFromEmail(null)).toBe("");
  });
});

describe("toSignedInUser", () => {
  const unis = [{ id: "unza", name: "University of Zambia" }];
  it("uses the profile and resolves the university", () => {
    expect(
      toSignedInUser(
        { email: "a@b.com" },
        { name: "Mwila", phone: "097", universityId: "unza" },
        unis,
      ),
    ).toEqual({
      name: "Mwila",
      email: "a@b.com",
      phone: "097",
      universityId: "unza",
      university: "University of Zambia",
    });
  });
  it("falls back to the email name when the profile is empty", () => {
    const u = toSignedInUser({ email: "mwila.banda@x.com" }, null, unis);
    expect(u.name).toBe("Mwila Banda");
    expect(u.university).toBeUndefined();
    expect(u.universityId).toBeNull();
  });
});
