// Server-only code must stay out of the browser bundle. Needs a build, which is slow, so it runs
// against .output/public when present (CI: `bun run check:bundle` builds first, then checks).
import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs script, no types
import { findLeaks, FORBIDDEN } from "../../scripts/check-bundle.mjs";

describe("bundle boundary", () => {
  it("server-only helpers use the .server.ts convention (import protection)", () => {
    const files = readdirSync("src/lib/db");
    for (const f of ["service.server.ts", "auth.server.ts", "admin-actor.server.ts"])
      expect(files).toContain(f);
  });
  it.skipIf(!existsSync(".output/public"))("browser bundle has no server-only identifiers", () => {
    expect(FORBIDDEN.length).toBeGreaterThan(0);
    expect(findLeaks()).toEqual([]);
  });
});
