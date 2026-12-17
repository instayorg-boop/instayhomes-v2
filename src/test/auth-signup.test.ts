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

  it("sends the WhatsApp number with the signup so the profile keeps it", async () => {
    mocks.signUp.mockResolvedValue({
      data: { user: { identities: [{}] }, session: null },
      error: null,
    });

    await signUp("Amina Banda", "amina@example.com", "password123", "+260971234567");

    expect(mocks.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: {
          data: expect.objectContaining({ full_name: "Amina Banda", phone: "+260971234567" }),
        },
      }),
    );
  });
});
