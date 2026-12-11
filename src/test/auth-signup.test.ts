import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ signUp: vi.fn() }));

vi.mock("@/lib/db/client", () => ({
  supabase: { auth: { signUp: mocks.signUp } },
  dbConfigured: true,
}));

import { signUp } from "@/lib/auth";

describe("signUp", () => {
  beforeEach(() => {
    mocks.signUp.mockReset();
  });

  it("reports an existing account for Supabase's obfuscated signup response", async () => {
    mocks.signUp.mockResolvedValue({
      data: { user: { identities: [] }, session: null },
      error: null,
    });

    await expect(signUp("Amina Banda", "amina@example.com", "password123")).resolves.toEqual({
      error: "Email already registered.",
      needsEmailVerification: false,
    });
  });
});
