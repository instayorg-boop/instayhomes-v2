import { beforeEach, describe, expect, it, vi } from "vitest";

// requirePermission talks to Supabase twice: auth.getUser (token -> user) and the user_roles /
// team_members lookups on the service client. Both are stubbed here.
const state = vi.hoisted(() => ({
  user: { id: "u1", email: "a@b.com" } as { id: string; email: string } | null,
  isAdmin: true,
  member: null as { id: string; name: string; email: string; role: string; status: string } | null,
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: {
      getUser: async () =>
        state.user
          ? { data: { user: state.user }, error: null }
          : { data: { user: null }, error: {} },
    },
  }),
}));
vi.mock("@/lib/db/service.server", () => ({
  serviceClient: () => ({
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: state.isAdmin ? { role: "admin" } : null,
              error: null,
            }),
          }),
          maybeSingle: async () => ({
            data: table === "team_members" ? state.member : null,
            error: null,
          }),
        }),
      }),
    }),
  }),
}));

import { AuthError, requirePermission } from "@/lib/db/auth.server";
import { shouldTouchActive, toTeamMember } from "@/lib/db/team";

const req = (token: string | null) =>
  new Request("http://x.test", { headers: token ? { authorization: `Bearer ${token}` } : {} });
const row = (role: string, status = "active") => ({
  id: "m1",
  name: "Mwansa",
  email: "a@b.com",
  role,
  status,
});

beforeEach(() => {
  process.env["SUPABASE_URL"] = "http://x.test";
  process.env["SUPABASE_PUBLISHABLE_KEY"] = "k";
  state.user = { id: "u1", email: "a@b.com" };
  state.isAdmin = true;
  state.member = row("owner");
});

const code = async (p: Promise<unknown>) =>
  p.then(
    () => 200,
    (e: unknown) => (e instanceof AuthError ? e.statusCode : 500),
  );

describe("requirePermission", () => {
  it("lets an active owner manage the team and returns their row", async () => {
    const r = await requirePermission(req("t"), "team");
    expect(r.member).toMatchObject({ id: "m1", role: "owner" });
  });
  it("401 without a valid token", async () => {
    expect(await code(requirePermission(req(null), "team"))).toBe(401);
    state.user = null;
    expect(await code(requirePermission(req("t"), "team"))).toBe(401);
  });
  it("403 for a user who is not an admin, even with an owner row", async () => {
    state.isAdmin = false;
    expect(await code(requirePermission(req("t"), "team"))).toBe(403);
  });
  it("403 for an admin with no team row", async () => {
    state.member = null;
    expect(await code(requirePermission(req("t"), "overview"))).toBe(403);
  });
  it("403 when the role lacks the permission, 200 when it has it", async () => {
    state.member = row("manager");
    expect(await code(requirePermission(req("t"), "team"))).toBe(403);
    expect(await code(requirePermission(req("t"), "reports"))).toBe(200);
  });
  it("403 for deactivated and invited members", async () => {
    state.member = row("owner", "deactivated");
    expect(await code(requirePermission(req("t"), "overview"))).toBe(403);
    state.member = row("owner", "invited");
    expect(await code(requirePermission(req("t"), "overview"))).toBe(403);
  });
});

describe("team helpers", () => {
  it("maps a row, and an unknown role gets the least powerful one", () => {
    const base = {
      id: "m",
      user_id: "u",
      name: "N",
      email: "e@x.com",
      status: "active",
      invited_at: "2026-12-01T00:00:00Z",
      invited_by: null,
      last_active_at: null,
    };
    expect(toTeamMember({ ...base, role: "editor" })).toMatchObject({
      role: "editor",
      userId: "u",
      invitedAt: "2026-12-01T00:00:00Z",
    });
    expect(toTeamMember({ ...base, role: "root" }).role).toBe("support");
  });
  it("only writes last_active_at when it is stale", () => {
    const now = Date.parse("2026-12-07T10:00:00Z");
    expect(shouldTouchActive(null, now)).toBe(true);
    expect(shouldTouchActive("2026-12-07T09:58:00Z", now)).toBe(false);
    expect(shouldTouchActive("2026-12-07T09:50:00Z", now)).toBe(true);
  });
});
