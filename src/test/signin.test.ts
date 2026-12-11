import { describe, expect, it } from "vitest";
import {
  describeSignInError,
  joinName,
  nameFromEmail,
  splitName,
  toSignedInUser,
} from "@/lib/signin";

describe("describeSignInError", () => {
  it("returns null without a message", () => {
    expect(describeSignInError(null)).toBeNull();
  });
  it("explains rate limits", () => {
    expect(describeSignInError("Request rate limit reached")?.kind).toBe("rate");
  });
  it("explains password and existing-account problems", () => {
    expect(describeSignInError("Invalid login credentials")?.kind).toBe("password");
    expect(describeSignInError("Password should be at least 8 characters.")?.kind).toBe("password");
    expect(describeSignInError("User already registered")).toEqual({
      kind: "account",
      text: "An account with that email already exists. Log in instead, or use a different email.",
    });
  });
  it("detects network failures and falls back", () => {
    expect(describeSignInError("Failed to fetch")?.kind).toBe("network");
    expect(describeSignInError("boom")?.kind).toBe("other");
  });
  it("explains invalid or expired verification codes", () => {
    expect(describeSignInError("Token has expired or is invalid")?.text).toMatch(
      /incorrect or expired/,
    );
  });
});

describe("names", () => {
  it("splits and joins", () => {
    expect(splitName("  Mwila  Chanda Banda ")).toEqual({ first: "Mwila", last: "Chanda Banda" });
    expect(splitName("")).toEqual({ first: "", last: "" });
    expect(joinName(" Mwila ", " Banda ")).toBe("Mwila Banda");
    expect(joinName("Mwila", "")).toBe("Mwila");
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
