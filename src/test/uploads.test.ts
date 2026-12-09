import { describe, expect, it } from "vitest";
import {
  assertSavableImageSrc,
  buildUploadPath,
  extForType,
  LOGO_MAX_BYTES,
  MAX_DATA_URL_CHARS,
  PHOTO_MAX_BYTES,
  shouldCompress,
  targetDimensions,
  uploadFolder,
  validateImageUpload,
  validateImageFile,
} from "@/lib/db/uploads";

describe("targetDimensions", () => {
  it("downsizes the longest side to 1600 and keeps the ratio", () => {
    expect(targetDimensions(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(targetDimensions(3000, 6000)).toEqual({ width: 800, height: 1600 });
  });
  it("never enlarges", () => {
    expect(targetDimensions(800, 600)).toEqual({ width: 800, height: 600 });
    expect(targetDimensions(1600, 1600)).toEqual({ width: 1600, height: 1600 });
  });
  it("handles bad input", () => {
    expect(targetDimensions(0, 10)).toEqual({ width: 0, height: 0 });
    expect(targetDimensions(10000, 1).height).toBe(1);
  });
});

describe("shouldCompress", () => {
  it("skips svg and gif", () => {
    expect(shouldCompress("image/svg+xml")).toBe(false);
    expect(shouldCompress("image/gif")).toBe(false);
    expect(shouldCompress("image/jpeg")).toBe(true);
    expect(shouldCompress("image/png")).toBe(true);
  });
});

describe("upload paths", () => {
  it("builds listing, draft and university paths", () => {
    expect(uploadFolder({ kind: "listing", listingId: "ls-1" })).toBe("listings/ls-1");
    expect(uploadFolder({ kind: "listing" })).toBe("listings/draft");
    expect(uploadFolder({ kind: "listing", listingId: "../x" })).toBe("listings/draft");
    expect(buildUploadPath({ kind: "listing", listingId: "ls-1" }, "image/webp", "u1")).toBe(
      "listings/ls-1/u1.webp",
    );
    expect(buildUploadPath({ kind: "university" }, "image/png", "u2")).toBe("universities/u2.png");
  });
});

describe("validateImageFile", () => {
  const f = (type: string, size: number) => ({ name: "a.x", type, size });
  it("accepts images within the limits", () => {
    expect(validateImageFile(f("image/jpeg", PHOTO_MAX_BYTES), "photo")).toBeNull();
    expect(validateImageFile(f("image/png", 100), "logo")).toBeNull();
    expect(validateImageFile(f("image/gif", 100), "logo")).toBeNull();
  });
  it("rejects non-images, svg (photos and logos), avif and oversize files with a message", () => {
    expect(validateImageFile(f("application/pdf", 10), "photo")).toMatch(/not a supported image/);
    expect(validateImageFile(f("image/svg+xml", 10), "photo")).toMatch(/not a supported image/);
    expect(validateImageFile(f("image/svg+xml", 10), "logo")).toMatch(/not a supported image/);
    expect(validateImageFile(f("image/avif", 10), "photo")).toMatch(/not a supported image/);
    expect(extForType("image/svg+xml")).toBeUndefined();
    expect(validateImageFile(f("image/jpeg", PHOTO_MAX_BYTES + 1), "photo")).toMatch(/8 MB/);
    expect(validateImageFile(f("image/png", LOGO_MAX_BYTES + 1), "logo")).toMatch(/2 MB/);
  });
});

describe("validateImageUpload", () => {
  it("applies image type and size limits to server upload requests", () => {
    expect(validateImageUpload("image/webp", PHOTO_MAX_BYTES, "photo")).toBeNull();
    expect(validateImageUpload("image/png", LOGO_MAX_BYTES, "logo")).toBeNull();
    expect(validateImageUpload("image/svg+xml", 10, "photo")).toMatch(/not a supported image/);
    expect(validateImageUpload("image/jpeg", LOGO_MAX_BYTES + 1, "logo")).toMatch(
      /The limit is 2 MB/,
    );
  });
});

describe("assertSavableImageSrc", () => {
  it("allows links and small data URLs, refuses big data URLs", () => {
    expect(() => assertSavableImageSrc("https://x/y.jpg")).not.toThrow();
    expect(() => assertSavableImageSrc("data:image/png;base64,AAAA")).not.toThrow();
    expect(() =>
      assertSavableImageSrc("data:image/png;base64," + "A".repeat(MAX_DATA_URL_CHARS)),
    ).toThrow();
  });
});
