// The team: who is on it, their role and what that role may do.
// With a database the team lives in team_members (src/lib/db/team.ts: server functions that
// re-check every rule and the caller's permission). The pure rules are in src/lib/team-core.ts and
// run in the browser (menus, forms) and on the server. `currentId` is the signed-in user's own
// team_members row. Without a database configured (local demo, tests) the sample team below is
// kept in this browser so the screens still work.
import { useEffect } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { readJson, useJson, writeJson } from "@/lib/store";
import { logChange } from "@/lib/admin-audit";
import { useAuth } from "@/lib/auth";
import { dbConfigured } from "@/lib/db/client";
import {
  changeRoleFn,
  deactivateMemberFn,
  fetchTeamFn,
  inviteMemberFn,
  reactivateMemberFn,
  resendInviteFn,
  touchActiveFn,
} from "@/lib/db/team";
import {
  acceptInviteError,
  can,
  deactivateError,
  inviteError,
  reactivateError,
  roleChangeError,
  roleLabel,
  roles,
  type InviteInput,
  type MemberStatus,
  type Role,
  type TeamMember,
  type TeamResult,
  type TeamState,
} from "@/lib/team-core";

export * from "@/lib/team-core";

const seed: TeamState = {
  currentId: "t-mwansa",
  members: [
    {
      id: "t-mwansa",
      name: "Mwansa K.",
      email: "mwansa@instayhomes.com",
      role: "owner",
      status: "active",
      invitedAt: "2026-06-01T08:00:00Z",
      invitedBy: null,
      lastActiveAt: "2026-11-29T08:00:00Z",
    },
    {
      id: "t-bupe",
      name: "Bupe S.",
      email: "bupe@instayhomes.com",
      role: "support",
      status: "active",
      invitedAt: "2026-09-10T08:00:00Z",
      invitedBy: "t-mwansa",
      lastActiveAt: "2026-11-28T10:15:00Z",
    },
    {
      id: "t-chola",
      name: "Chola N.",
      email: "chola@instayhomes.com",
      role: "editor",
      status: "active",
      invitedAt: "2026-10-02T08:00:00Z",
      invitedBy: "t-mwansa",
      lastActiveAt: "2026-11-27T15:00:00Z",
    },
    {
      id: "t-lubasi",
      name: "Lubasi M.",
      email: "lubasi@instayhomes.com",
      role: "manager",
      status: "invited",
      invitedAt: "2026-11-25T08:00:00Z",
      invitedBy: "t-mwansa",
      lastActiveAt: null,
    },
  ],
};
const KEY = "instayhomes-admin-team-demo";
const NO_TEAM: TeamState = { members: [], currentId: "" };
/** Someone who can do nothing: shown while the team loads, or to an admin with no team row. */
const NOBODY: TeamMember = {
  id: "",
  name: "Admin",
  email: "",
  role: "support",
  status: "deactivated",
  invitedAt: "1970-01-01T00:00:00Z",
  invitedBy: null,
  lastActiveAt: null,
  userId: null,
};
export const teamKey = ["admin", "team"] as const;
let activeClient: QueryClient | null = null;
const teamQuery = (enabled: boolean) => ({
  queryKey: teamKey,
  queryFn: () => fetchTeamFn(),
  enabled: dbConfigured && enabled,
  staleTime: 30_000,
  retry: 1,
});
const refreshTeam = () => activeClient?.invalidateQueries({ queryKey: teamKey });
const cached = () => activeClient?.getQueryData<TeamState>(teamKey) ?? NO_TEAM;

/** The team. From the database (once an admin is signed in); the sample team without one. */
export function useTeam(): TeamState {
  const client = useQueryClient();
  activeClient = client;
  const { isAdmin } = useAuth();
  const local = useJson<TeamState>(KEY, seed);
  const { data } = useQuery(teamQuery(isAdmin));
  return dbConfigured ? (data ?? NO_TEAM) : local;
}
/** False while the team is loading from the database, so screens can wait before saying "no access". */
export function useTeamReady(): boolean {
  const client = useQueryClient();
  activeClient = client;
  const { isAdmin } = useAuth();
  const { isSuccess } = useQuery(teamQuery(isAdmin));
  return !dbConfigured || isSuccess;
}
const readTeamState = (): TeamState => (dbConfigured ? cached() : readJson<TeamState>(KEY, seed));
export const readTeam = () => readJson<TeamState>(KEY, seed);
export const saveTeam = (state: TeamState) => writeJson(KEY, state);

/**
 * The signed-in member. With a database that is their own team row, with no fallback: someone who
 * is deactivated or not on the team gets no permissions. (Demo only: the chosen member if still
 * active, otherwise the first active owner.)
 */
export const memberOf = (state: TeamState): TeamMember => {
  const chosen = state.members.find((m) => m.id === state.currentId);
  if (dbConfigured) return chosen ?? NOBODY;
  if (chosen?.status === "active") return chosen;
  return (
    state.members.find((m) => m.status === "active" && m.role === "owner") ??
    chosen ??
    state.members[0]!
  );
};
/** The signed-in team member, for actions (not a hook). */
export const getCurrentAdmin = () => memberOf(readTeamState());
export const useCurrentAdmin = () => memberOf(useTeam());

export const useCan = () => {
  const me = useCurrentAdmin();
  return (permission: Parameters<typeof can>[1]) => can(me, permission);
};

/** Keeps "last active" fresh for the signed-in member (the server only writes every few minutes). */
export function useTrackActivity() {
  const me = useCurrentAdmin();
  useEffect(() => {
    if (dbConfigured && me.id && me.status === "active") void touchActiveFn().catch(() => {});
  }, [me.id, me.status]);
}

export const memberName = (state: TeamState, id: string | null) =>
  id ? (state.members.find((m) => m.id === id)?.name ?? "Someone who left") : "—";

/** DEMO: switch who you're signed in as, to try each role. Not available with a database. */
export const switchCurrentAdmin = (id: string) => {
  if (dbConfigured) return;
  const state = readTeam();
  saveTeam({
    currentId: id,
    members: state.members.map((m) =>
      m.id === id ? { ...m, lastActiveAt: new Date().toISOString() } : m,
    ),
  });
};
export const resetTeam = () => writeJson(KEY, null);

/* ── Sample team actions (demo only; each checks the guard, saves, and writes to the activity log) ── */
/* ── Actions (each checks the guard, saves, and writes to the audit log) ── */
const notAllowed = (): TeamResult => ({ ok: false, error: "Only an owner can change the team." });
const update = (state: TeamState, id: string, patch: Partial<TeamMember>) => ({
  ...state,
  members: state.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
});
const log = (m: TeamMember, action: string, summary: string, reason?: string | null) =>
  logChange({
    area: "team",
    entityId: m.id,
    entityLabel: m.name,
    action,
    summary,
    reason: reason?.trim() || null,
  });

function localInviteMember(input: InviteInput): TeamResult {
  const state = readTeam();
  const me = memberOf(state);
  if (!can(me, "team")) return notAllowed();
  const error = inviteError(state, input);
  if (error) return { ok: false, error };
  const member: TeamMember = {
    id: `t-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
    name: input.name.trim(),
    email: input.email.trim(),
    role: input.role,
    status: "invited",
    invitedAt: new Date().toISOString(),
    invitedBy: me.id,
    lastActiveAt: null,
  };
  saveTeam({ ...state, members: [...state.members, member] });
  log(member, "invite", `Invited ${member.name} (${member.email}) as ${roleLabel[member.role]}`);
  return { ok: true, member };
}

/** DEMO: there's no email yet, so the owner can mark an invite as accepted. */
function localAcceptInvite(id: string): TeamResult {
  const state = readTeam();
  if (!can(memberOf(state), "team")) return notAllowed();
  const error = acceptInviteError(state, id);
  if (error) return { ok: false, error };
  const next = update(state, id, { status: "active", lastActiveAt: new Date().toISOString() });
  saveTeam(next);
  const member = next.members.find((m) => m.id === id)!;
  log(member, "accept-invite", `${member.name} accepted the invite (marked by hand, demo)`);
  return { ok: true, member };
}

function localChangeRole(id: string, role: Role, reason?: string): TeamResult {
  const state = readTeam();
  const me = memberOf(state);
  if (!can(me, "team")) return notAllowed();
  const error = roleChangeError(state, me.id, id, role);
  if (error) return { ok: false, error };
  const before = state.members.find((m) => m.id === id)!;
  const next = update(state, id, { role });
  saveTeam(next);
  const member = next.members.find((m) => m.id === id)!;
  log(
    member,
    "change-role",
    `Changed ${member.name}'s role from ${roleLabel[before.role]} to ${roleLabel[role]}`,
    reason,
  );
  return { ok: true, member };
}

function localDeactivateMember(id: string, reason?: string): TeamResult {
  const state = readTeam();
  const me = memberOf(state);
  if (!can(me, "team")) return notAllowed();
  const error = deactivateError(state, me.id, id);
  if (error) return { ok: false, error };
  const wasInvite = state.members.find((m) => m.id === id)!.status === "invited";
  const next = update(state, id, { status: "deactivated" });
  saveTeam(next);
  const member = next.members.find((m) => m.id === id)!;
  log(
    member,
    "deactivate",
    wasInvite ? `Cancelled ${member.name}'s invite` : `Deactivated ${member.name}`,
    reason,
  );
  return { ok: true, member };
}

/** Back to active, or back to invited if they never accepted. */
function localReactivateMember(id: string, reason?: string): TeamResult {
  const state = readTeam();
  if (!can(memberOf(state), "team")) return notAllowed();
  const error = reactivateError(state, id);
  if (error) return { ok: false, error };
  const before = state.members.find((m) => m.id === id)!;
  const next = update(state, id, { status: before.lastActiveAt ? "active" : "invited" });
  saveTeam(next);
  const member = next.members.find((m) => m.id === id)!;
  log(
    member,
    "reactivate",
    member.status === "active" ? `Reactivated ${member.name}` : `Restored ${member.name}'s invite`,
    reason,
  );
  return { ok: true, member };
}

function localResendInvite(id: string): TeamResult {
  const state = readTeam();
  if (!can(memberOf(state), "team")) return notAllowed();
  const error = acceptInviteError(state, id);
  if (error) return { ok: false, error };
  const member = state.members.find((m) => m.id === id)!;
  log(member, "resend-invite", `Sent ${member.name}'s invite again to ${member.email}`);
  return { ok: true, member };
}

/* ── Public actions: the database through server functions, or the sample team without one ── */
async function run(demo: () => TeamResult, remote: () => Promise<TeamResult>): Promise<TeamResult> {
  if (!dbConfigured) return demo();
  try {
    const result = await remote();
    await refreshTeam();
    return result;
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error && e.message ? e.message : "Something went wrong.",
    };
  }
}

export const inviteMember = (input: InviteInput) =>
  run(
    () => localInviteMember(input),
    () => inviteMemberFn({ data: input }),
  );
export const changeRole = (id: string, role: Role, reason?: string) =>
  run(
    () => localChangeRole(id, role, reason),
    () => changeRoleFn({ data: { id, role, reason: reason?.trim() || null } }),
  );
export const deactivateMember = (id: string, reason?: string) =>
  run(
    () => localDeactivateMember(id, reason),
    () => deactivateMemberFn({ data: { id, reason: reason?.trim() || null } }),
  );
export const reactivateMember = (id: string, reason?: string) =>
  run(
    () => localReactivateMember(id, reason),
    () => reactivateMemberFn({ data: { id, reason: reason?.trim() || null } }),
  );
export const resendInvite = (id: string) =>
  run(
    () => localResendInvite(id),
    () => resendInviteFn({ data: { id } }),
  );
/** DEMO only (no database): people join by signing in with the invited email. */
export const acceptInvite = (id: string): Promise<TeamResult> =>
  Promise.resolve(
    dbConfigured
      ? { ok: false, error: "They join by signing in with the invited email." }
      : localAcceptInvite(id),
  );

/* ── Helpers for the Team page ── */

/** The Team page's URL search: `?member=<id>` opens that person's details. */
export type TeamSearch = { member?: string };
export const teamSearch = (s: Record<string, unknown>): TeamSearch =>
  typeof s["member"] === "string" && s["member"].trim() ? { member: s["member"].trim() } : {};

/** One line for the top of the page, e.g. "3 people · 1 invite waiting · 1 deactivated". */
export function teamSummary(state: TeamState): string {
  const count = (status: MemberStatus) => state.members.filter((m) => m.status === status).length;
  const active = count("active");
  const invited = count("invited");
  const off = count("deactivated");
  const parts = [`${active} ${active === 1 ? "person" : "people"}`];
  if (invited) parts.push(`${invited} ${invited === 1 ? "invite" : "invites"} waiting`);
  if (off) parts.push(`${off} deactivated`);
  return parts.join(" · ");
}

/** Active first, then invites, then deactivated; by name within each. */
export function sortMembers(members: TeamMember[]): TeamMember[] {
  const order: Record<MemberStatus, number> = { active: 0, invited: 1, deactivated: 2 };
  return [...members].sort(
    (a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name),
  );
}

/** Why `actorId` can't change this person's role at all right now, or null if they can. */
export function roleLockReason(state: TeamState, actorId: string, targetId: string): string | null {
  const target = state.members.find((m) => m.id === targetId);
  if (!target) return "We couldn't find this person.";
  if (targetId === actorId) return "You can't change your own role. Ask another owner.";
  if (target.status === "deactivated") return "Reactivate them first to change their role.";
  return roleChangeError(
    state,
    actorId,
    targetId,
    roles.find((r) => r !== target.role)!,
  );
}

/** What the signed-in admin can do to one person, for menus and buttons. */
export function memberActions(state: TeamState, actorId: string, targetId: string) {
  const target = state.members.find((m) => m.id === targetId);
  const status = target?.status;
  return {
    changeRole: !!target && !roleLockReason(state, actorId, targetId),
    resendInvite: status === "invited",
    // Marking by hand is a demo stand-in; with a database, people join by signing in.
    acceptInvite: status === "invited" && !dbConfigured,
    cancelInvite: status === "invited" && !deactivateError(state, actorId, targetId),
    deactivate: status === "active" && !deactivateError(state, actorId, targetId),
    reactivate: status === "deactivated",
  };
}

/* ── Dates on the Team page ── */
export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** "Today", "Yesterday", "3 days ago", then the date. */
export function ago(iso: string, now = new Date()) {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((day(now) - day(new Date(iso))) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return shortDate(iso);
}
