import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createR2UploadUrl, publicR2Url } from "@/lib/db/r2.server";

const envNames = [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
  "R2_PUBLIC_URL",
] as const;
const previous = new Map<string, string | undefined>();

beforeEach(() => {
  for (const name of envNames) previous.set(name, process.env[name]);
  process.env["R2_ACCOUNT_ID"] = "0123456789abcdef0123456789abcdef";
  process.env["R2_ACCESS_KEY_ID"] = "test-access-key";
  process.env["R2_SECRET_ACCESS_KEY"] = "test-secret-key";
  process.env["R2_BUCKET_NAME"] = "instayhomes-media-dev";
  process.env["R2_PUBLIC_URL"] = "https://images-dev.instayhomes.com";
});

afterEach(() => {
  for (const name of envNames) {
    const value = previous.get(name);
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  previous.clear();
});

describe("R2 image URLs", () => {
  it("builds a public URL from the configured image domain and key", () => {
    expect(publicR2Url("listings/home-1/photo.webp")).toBe(
      "https://images-dev.instayhomes.com/listings/home-1/photo.webp",
    );
  });

  it("signs a short-lived PUT request for the configured bucket", async () => {
    const signed = new URL(
      await createR2UploadUrl("listings/home-1/photo.webp", "image/webp", 1234),
    );
    expect(signed.hostname).toBe("0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com");
    expect(signed.pathname).toBe("/instayhomes-media-dev/listings/home-1/photo.webp");
    expect(signed.searchParams.get("X-Amz-Algorithm")).toBe("AWS4-HMAC-SHA256");
    expect(signed.searchParams.get("X-Amz-Expires")).toBe("300");
    const signedHeaders = signed.searchParams.get("X-Amz-SignedHeaders");
    expect(signedHeaders).toContain("content-length");
    expect(signedHeaders).toContain("content-type");
  });
});
