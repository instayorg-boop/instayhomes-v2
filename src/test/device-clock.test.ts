// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const HOUR = 3_600_000;
const realNow = Date.now.bind(Date);
const encode = (value: unknown) => btoa(JSON.stringify(value)).replace(/=+$/, "");
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });

let refreshes = 0;
/** A session as Supabase issues it: every time is on the server's (correct) clock. */
function serverSession() {
  const now = Math.floor(realNow() / 1000);
  return {
    access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: "u1", iat: now, exp: now + 3600 })}.c2ln`,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: now + 3600,
    refresh_token: `refresh-${refreshes}`,
    user: { id: "u1", email: "amina@example.com" },
  };
}

describe("signing in on a device with the wrong time", () => {
  beforeEach(() => {
    refreshes = 0;
    localStorage.clear();
    vi.resetModules();
    vi.stubEnv("VITE_SUPABASE_URL", "https://project.test");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "key");
    vi.stubGlobal("fetch", async (request: RequestInfo | URL) => {
      const url = String(request);
      if (url.includes("grant_type=password") || url.includes("/auth/v1/verify"))
        return json(serverSession());
      if (url.includes("grant_type=refresh_token")) {
        refreshes += 1;
        // Supabase's per-address limit.
        return refreshes > 30
          ? json({ code: "over_request_rate_limit", message: "Request rate limit reached" }, 429)
          : json(serverSession());
      }
      return json([]);
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each([
    ["correct", 0],
    ["two hours fast", 2 * HOUR],
    ["a year fast", 365 * 24 * HOUR],
    ["two hours slow", -2 * HOUR],
  ])("stays signed in when the clock is %s", async (_label, offset) => {
    vi.spyOn(Date, "now").mockImplementation(() => realNow() + offset);
    const { supabase } = await import("@/lib/db/client");
    const { logIn, verifySignupCode, getAuthState } = await import("@/lib/auth");
    getAuthState(); // start the store, which reloads the profile on every auth event

    expect(await logIn("amina@example.com", "password123")).toEqual({ error: null });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(refreshes).toBe(0);
    expect(getAuthState().status).toBe("signedIn");

    expect(await verifySignupCode("amina@example.com", "123456")).toEqual({ error: null });
    expect(refreshes).toBe(0);

    // A real refresh also lands on the device's clock, so it doesn't start a loop.
    await supabase.auth.refreshSession();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(refreshes).toBe(1);
    expect(getAuthState().status).toBe("signedIn");
    await supabase.auth.stopAutoRefresh();
  });
});
