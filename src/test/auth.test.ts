import { describe, expect, it } from "vitest";
import { mapRoles, parseBearer, safePath } from "@/lib/auth-core";

describe("parseBearer", () => {
  it("extracts the token", () => {
    expect(parseBearer("Bearer abc.def.ghi")).toBe("abc.def.ghi");
    expect(parseBearer("bearer abc")).toBe("abc");
  });
  it("rejects missing or malformed headers", () => {
    expect(parseBearer(null)).toBeNull();
    expect(parseBearer("")).toBeNull();
    expect(parseBearer("Basic abc")).toBeNull();
    expect(parseBearer("Bearer")).toBeNull();
    expect(parseBearer("Bearer a b")).toBeNull();
  });
});

describe("mapRoles", () => {
  it("keeps known roles once", () => {
    expect(mapRoles([{ role: "student" }, { role: "admin" }, { role: "student" }])).toEqual([
      "student",
      "admin",
    ]);
  });
  it("drops unknown values and handles null", () => {
    expect(mapRoles([{ role: "root" }, { role: 3 }])).toEqual([]);
    expect(mapRoles(null)).toEqual([]);
  });
});

describe("safePath", () => {
  it("allows same-site paths", () => {
    expect(safePath("/plans?x=1")).toBe("/plans?x=1");
  });
  it("blocks open redirects", () => {
    for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", undefined, 5]) {
      expect(safePath(bad)).toBe("/");
    }
  });
});
