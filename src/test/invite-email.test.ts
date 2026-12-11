import { afterEach, describe, expect, it, vi } from "vitest";
import { sendInviteEmail } from "@/lib/db/invite-email.server";

const invite = {
  name: "Amina Banda",
  email: "amina@example.com",
  role: "Support",
  origin: "https://instayhomes.com",
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sendInviteEmail", () => {
  it.each(["signup", "login"] as const)("sends the invitee to %s mode", async (mode) => {
    vi.stubEnv("RESEND_API_KEY", "test-token");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await sendInviteEmail({ ...invite, mode })).toBe(true);

    const request = fetchMock.mock.calls[0]?.[1];
    const body = JSON.parse(String(request?.body)) as { to: string[]; html: string; text: string };
    expect(body.to).toEqual([invite.email]);
    expect(body.html).toContain(`mode=${mode}`);
    expect(body.html).toContain(mode === "signup" ? "Create your account" : "Log in");
    expect(body.text).toContain("from=%2Fadmin");
    if (mode === "signup") expect(body.text).toContain("verify it to activate your team access");
  });

  it("reports missing Resend configuration without attempting a request", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);

    expect(await sendInviteEmail({ ...invite, mode: "signup" })).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports provider rejection instead of claiming the email was sent", async () => {
    vi.stubEnv("RESEND_API_KEY", "test-token");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await sendInviteEmail({ ...invite, mode: "signup" })).toBe(false);
  });
});
