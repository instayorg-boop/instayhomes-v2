import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/lib/db/client", () => ({ dbConfigured: false }));

import {
  ago,
  can,
  changeRole,
  deactivateError,
  memberActions,
  resendInvite,
  roleLockReason,
  sortMembers,
  teamSearch,
  teamSummary,
  deactivateMember,
  getCurrentAdmin,
  inviteError,
  inviteMember,
  memberOf,
  reactivateMember,
  readTeam,
  roleChangeError,
  rolePermissions,
  saveTeam,
  type Permission,
  type TeamMember,
  type TeamState,
} from "@/lib/admin-team";
import { readJson } from "@/lib/store";
import { teamFixture } from "./fixtures/team";

const member = (
  id: string,
  role: TeamMember["role"],
  status: TeamMember["status"] = "active",
): TeamMember => ({
  id,
  name: id,
  email: `${id}@instayhomes.com`,
  role,
  status,
  invitedAt: "2026-10-01T08:00:00Z",
  invitedBy: null,
  lastActiveAt: status === "invited" ? null : "2026-11-01T08:00:00Z",
});
const state = (...members: TeamMember[]): TeamState => ({ currentId: members[0]!.id, members });
const auditKey = "instayhomes-admin-audit-demo";

beforeEach(() => {
  window.localStorage.clear();
  saveTeam(teamFixture);
});
const switchCurrentAdmin = (id: string) => saveTeam({ ...readTeam(), currentId: id });

describe("permissions per role", () => {
  const yes = (role: TeamMember["role"], p: Permission) => can({ role, status: "active" }, p);
  it("owner can do everything", () => expect(rolePermissions.owner.length).toBe(15));
  it("manager sees revenue but not expenses or the team", () => {
    expect(yes("manager", "finance.revenue")).toBe(true);
    expect(yes("manager", "finance.expenses")).toBe(false);
    expect(yes("manager", "team")).toBe(false);
    expect(yes("manager", "activity")).toBe(true);
  });
  it("editor only has listings, landlords and universities", () => {
    expect(yes("editor", "listings")).toBe(true);
    expect(yes("editor", "universities")).toBe(true);
    expect(yes("editor", "users.view")).toBe(false);
    expect(yes("editor", "reports")).toBe(false);
  });
  it("support handles reports and gives access, but can't refund", () => {
    expect(yes("support", "reports")).toBe(true);
    expect(yes("support", "users.grant")).toBe(true);
    expect(yes("support", "users.manage")).toBe(false);
    expect(yes("support", "finance.revenue")).toBe(false);
  });
  it("only owners have the team permission", () => {
    expect(
      (["owner", "manager", "editor", "support"] as const).filter((r) => yes(r, "team")),
    ).toEqual(["owner"]);
  });
  it("invited and deactivated people can't do anything", () => {
    expect(can({ role: "owner", status: "invited" }, "overview")).toBe(false);
    expect(can({ role: "owner", status: "deactivated" }, "overview")).toBe(false);
  });
});

describe("team guards", () => {
  it("you can't deactivate yourself", () => {
    const s = state(member("a", "owner"), member("b", "owner"));
    expect(deactivateError(s, "a", "a")).toMatch(/yourself/);
    expect(deactivateError(s, "a", "b")).toBeNull();
  });
  it("the last active owner can't be deactivated or demoted", () => {
    const s = state(
      member("m", "manager"),
      member("o", "owner"),
      member("old", "owner", "deactivated"),
    );
    expect(deactivateError(s, "m", "o")).toMatch(/at least one active owner/);
    expect(roleChangeError(s, "m", "o", "manager")).toMatch(/at least one active owner/);
  });
  it("an invited owner doesn't count as an active owner", () => {
    const s = state(member("o", "owner"), member("x", "owner"), member("i", "owner", "invited"));
    expect(roleChangeError(s, "x", "o", "support")).toBeNull();
    const solo = state(
      member("o", "owner"),
      member("i", "owner", "invited"),
      member("m", "manager"),
    );
    expect(roleChangeError(solo, "m", "o", "support")).toMatch(/at least one active owner/);
  });
  it("you can't change your own role", () => {
    const s = state(member("a", "owner"), member("b", "owner"));
    expect(roleChangeError(s, "a", "a", "manager")).toMatch(/own role/);
  });
  it("no duplicate emails, ignoring case and spaces", () => {
    const s = state(member("a", "owner"));
    expect(
      inviteError(s, { name: "Another", email: "  A@InstayHomes.com ", role: "support" }),
    ).toMatch(/already uses this email/);
    expect(
      inviteError(s, { name: "New", email: "new@instayhomes.com", role: "support" }),
    ).toBeNull();
    expect(inviteError(s, { name: "", email: "x@y.com", role: "support" })).toMatch(/name/);
    expect(inviteError(s, { name: "Bad", email: "not-an-email", role: "support" })).toMatch(
      /valid email/,
    );
  });
});

describe("team actions", () => {
  it("invite, change role, deactivate and reactivate, each logged", async () => {
    const inv = await inviteMember({
      name: "Taonga P.",
      email: "taonga@instayhomes.com",
      role: "support",
    });
    expect(inv.ok).toBe(true);
    if (inv.ok) expect(inv.warning).toBe("Demo mode does not send invite emails.");
    const id = inv.ok ? inv.member.id : "";
    expect(readTeam().members.find((m) => m.id === id)?.status).toBe("invited");
    expect(
      (await inviteMember({ name: "Again", email: "TAONGA@instayhomes.com", role: "editor" })).ok,
    ).toBe(false);

    // People join by signing in with the invited email; here we mark that by hand.
    saveTeam({
      ...readTeam(),
      members: readTeam().members.map((m) =>
        m.id === id ? { ...m, status: "active" as const, lastActiveAt: "2026-11-02T08:00:00Z" } : m,
      ),
    });
    expect((await changeRole(id, "manager", "Running reports now")).ok).toBe(true);
    expect((await deactivateMember(id)).ok).toBe(true);
    expect(readTeam().members.find((m) => m.id === id)?.status).toBe("deactivated");
    expect((await reactivateMember(id)).ok).toBe(true);
    expect(readTeam().members.find((m) => m.id === id)?.status).toBe("active");

    const log = readJson<
      { area: string; action: string; entityId: string; reason: string | null }[]
    >(auditKey, []);
    const mine = log.filter((e) => e.entityId === id);
    expect(mine.map((e) => e.action)).toEqual([
      "reactivate",
      "deactivate",
      "change-role",
      "invite",
    ]);
    expect(mine.every((e) => e.area === "team")).toBe(true);
    expect(mine.find((e) => e.action === "change-role")?.reason).toBe("Running reports now");
  });

  it("the owner can't deactivate themself through the action", async () => {
    const res = await deactivateMember("t-mwansa");
    expect(res.ok).toBe(false);
  });

  it("only owners can change the team", async () => {
    switchCurrentAdmin("t-bupe"); // support
    expect(
      (await inviteMember({ name: "X", email: "x@instayhomes.com", role: "support" })).ok,
    ).toBe(false);
  });

  it("if the signed-in admin is deactivated, falls back to an active owner", async () => {
    const s = state(member("o", "owner"), member("m", "manager"));
    saveTeam({ ...s, currentId: "m" });
    expect(getCurrentAdmin().id).toBe("m");
    switchCurrentAdmin("o");
    expect((await deactivateMember("m")).ok).toBe(true);
    saveTeam({ ...readTeam(), currentId: "m" });
    expect(getCurrentAdmin().id).toBe("o");
    expect(memberOf({ ...readTeam(), currentId: "gone" }).id).toBe("o");
  });
});

describe("with no team", () => {
  it("starts empty: nobody is signed in and can do nothing", () => {
    window.localStorage.clear();
    expect(readTeam()).toEqual({ members: [], currentId: "" });
    expect(can(getCurrentAdmin(), "overview")).toBe(false);
    expect(teamSummary(readTeam())).toBe("0 people");
    expect(sortMembers([])).toEqual([]);
  });
});

describe("team page helpers", () => {
  it("reads ?member= from the URL and ignores anything else", () => {
    expect(teamSearch({ member: "t-bupe" })).toEqual({ member: "t-bupe" });
    expect(teamSearch({ member: "  " })).toEqual({});
    expect(teamSearch({ member: 3 })).toEqual({});
    expect(teamSearch({})).toEqual({});
  });

  it("sums up the team in one line", () => {
    expect(teamSummary(state(member("a", "owner")))).toBe("1 person");
    expect(
      teamSummary(
        state(
          member("a", "owner"),
          member("b", "support"),
          member("i", "editor", "invited"),
          member("d", "editor", "deactivated"),
        ),
      ),
    ).toBe("2 people · 1 invite waiting · 1 deactivated");
  });

  it("sorts active, then invited, then deactivated, by name", () => {
    const sorted = sortMembers([
      member("z", "owner", "deactivated"),
      member("b", "owner", "invited"),
      member("y", "owner"),
      member("a", "owner"),
    ]);
    expect(sorted.map((m) => m.id)).toEqual(["a", "y", "b", "z"]);
  });

  it("locks the role picker for yourself, the last owner and deactivated people", () => {
    const s = state(
      member("o", "owner"),
      member("m", "manager"),
      member("d", "support", "deactivated"),
    );
    expect(roleLockReason(s, "o", "o")).toMatch(/own role/);
    expect(roleLockReason(s, "m", "o")).toMatch(/at least one active owner/);
    expect(roleLockReason(s, "o", "d")).toMatch(/Reactivate/);
    expect(roleLockReason(s, "o", "m")).toBeNull();
  });

  it("offers only the actions that apply to each person", () => {
    const s = state(
      member("o", "owner"),
      member("m", "manager"),
      member("i", "support", "invited"),
      member("d", "support", "deactivated"),
    );
    expect(memberActions(s, "o", "o")).toEqual({
      changeRole: false,
      resendInvite: false,
      cancelInvite: false,
      deactivate: false,
      reactivate: false,
    });
    expect(memberActions(s, "o", "m")).toMatchObject({
      changeRole: true,
      deactivate: true,
      reactivate: false,
      resendInvite: false,
    });
    expect(memberActions(s, "o", "i")).toMatchObject({
      changeRole: true,
      resendInvite: true,
      cancelInvite: true,
      deactivate: false,
    });
    expect(memberActions(s, "o", "d")).toMatchObject({
      changeRole: false,
      reactivate: true,
      deactivate: false,
    });
  });

  it("resending an invite is logged, and only works for waiting invites", async () => {
    const result = await resendInvite("t-lubasi");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.warning).toBe("Demo mode does not send invite emails.");
    expect((await resendInvite("t-bupe")).ok).toBe(false);
    const log = readJson<{ action: string; entityId: string }[]>(auditKey, []);
    expect(log[0]).toMatchObject({ action: "resend-invite", entityId: "t-lubasi" });
  });

  it("says when someone was last active in plain words", () => {
    const now = new Date("2026-11-30T12:00:00Z");
    expect(ago("2026-11-30T08:00:00Z", now)).toBe("Today");
    expect(ago("2026-11-29T08:00:00Z", now)).toBe("Yesterday");
    expect(ago("2026-11-27T08:00:00Z", now)).toBe("3 days ago");
    expect(ago("2026-11-01T08:00:00Z", now)).toBe("1 Nov 2026");
  });
});
