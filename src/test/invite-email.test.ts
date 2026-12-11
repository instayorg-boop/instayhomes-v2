import { afterEach, describe, expect, it, vi } from "vitest";
import { sendInviteEmail } from "@/lib/db/invite-email.server";

const invite = {
  memberId: "member-1",
  origin: "https://instayhomes.com",
  authorization: "Bearer user-session-token",
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sendInviteEmail", () => {
  it.each(["signup", "login"] as const)("calls the Edge Function for %s mode", async (mode) => {
    vi.stubEnv("SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "publishable-test-key");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await sendInviteEmail({ ...invite, mode })).toEqual({ ok: true });

    const [url, request] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("https://project.supabase.co/functions/v1/send-team-invite");
    expect(request?.headers).toMatchObject({
      apikey: "publishable-test-key",
      authorization: invite.authorization,
    });
    expect(JSON.parse(String(request?.body))).toEqual({
      memberId: invite.memberId,
      origin: invite.origin,
      mode,
    });
  });

  it("reports missing Supabase configuration without attempting a request", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);

    expect(await sendInviteEmail({ ...invite, mode: "signup" })).toMatchObject({
      ok: false,
      error: "Supabase URL and publishable key must be configured on the server.",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("surfaces Edge Function errors instead of claiming the email was sent", async () => {
    vi.stubEnv("SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "publishable-test-key");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ error: "Resend is not configured." }), { status: 503 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    expect(await sendInviteEmail({ ...invite, mode: "signup" })).toEqual({
      ok: false,
      error: "Resend is not configured.",
    });
  });
});
