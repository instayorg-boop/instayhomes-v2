// DEMO team, roles and permissions, shaped like the real tables (team_members) and kept in
// this browser. Four fixed roles; a per-person override can come later. When auth is
// connected, `getCurrentAdmin` becomes the signed-in team member and the permission checks
// must also run on the server (RLS), not only in the menu.
import { readJson, useJson, writeJson } from "@/lib/store";
import { logChange } from "@/lib/admin-audit";

export type Role = "owner" | "manager" | "editor" | "support";

export type Permission =
  | "overview"
  | "users.view" // see users and their pages
  | "users.grant" // give access, extend access, add notes
  | "users.manage" // end access, refund
  | "finance.revenue" // money in, revenue figures
  | "finance.expenses" // money out, profit
  | "listings"
  | "landlords"
  | "universities"
  | "promos" // promo codes and partners
  | "traffic"
  | "reports"
  | "blog"
  | "team"
  | "activity";

export const roles: Role[] = ["owner", "manager", "editor", "support"];
export const roleLabel: Record<Role, string> = {
  owner: "Owner",
  manager: "Manager",
  editor: "Listings editor",
  support: "Support",
};
export const roleSummary: Record<Role, string> = {
  owner: "Everything, including finances and the team.",
  manager: "Users, listings, landlords, promos and reports. Sees revenue, not expenses.",
  editor: "Listings, availability, landlords and universities only.",
  support: "Views users, can give or extend access, handles reports.",
};

const all: Permission[] = [
  "overview",
  "users.view",
  "users.grant",
  "users.manage",
  "finance.revenue",
  "finance.expenses",
  "listings",
  "landlords",
  "universities",
  "promos",
  "traffic",
  "reports",
  "blog",
  "team",
  "activity",
];
export const allPermissions = all;
export const permissionLabel: Record<Permission, string> = {
  overview: "See the overview",
  "users.view": "See users",
  "users.grant": "Give or extend access, add notes",
  "users.manage": "End access and refund",
  "finance.revenue": "See revenue",
  "finance.expenses": "See expenses and profit",
  listings: "Listings",
  landlords: "Landlords",
  universities: "Universities",
  promos: "Promo codes and partners",
  traffic: "Traffic sources",
  reports: "Reports and Money-back claims",
  blog: "Blog posts",
  team: "Team and roles",
  activity: "Activity log",
};
export const rolePermissions: Record<Role, Permission[]> = {
  owner: all,
  manager: [
    "overview",
    "users.view",
    "users.grant",
    "users.manage",
    "finance.revenue",
    "listings",
    "landlords",
    "universities",
    "promos",
    "traffic",
    "reports",
    "blog",
    "activity",
  ],
  editor: ["overview", "listings", "landlords", "universities"],
  support: ["overview", "users.view", "users.grant", "reports"],
};

export type MemberStatus = "active" | "invited" | "deactivated";
export type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: MemberStatus;
  invitedAt: string; // ISO
  invitedBy: string | null; // member id
  lastActiveAt: string | null;
};

export type TeamState = { members: TeamMember[]; currentId: string };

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
export const useTeam = () => useJson<TeamState>(KEY, seed);
export const readTeam = () => readJson<TeamState>(KEY, seed);
export const saveTeam = (state: TeamState) => writeJson(KEY, state);

/** The chosen member if still active, otherwise the first active owner (e.g. after being deactivated). */
export const memberOf = (state: TeamState) => {
  const chosen = state.members.find((m) => m.id === state.currentId);
  if (chosen?.status === "active") return chosen;
  return (
    state.members.find((m) => m.status === "active" && m.role === "owner") ??
    chosen ??
    state.members[0]!
  );
};
/** The signed-in team member, for actions (not a hook). */
export const getCurrentAdmin = () => memberOf(readTeam());
export const useCurrentAdmin = () => memberOf(useTeam());

export const can = (member: Pick<TeamMember, "role" | "status">, permission: Permission) =>
  member.status === "active" && rolePermissions[member.role].includes(permission);
export const useCan = () => {
  const me = useCurrentAdmin();
  return (permission: Permission) => can(me, permission);
};

export const memberName = (state: TeamState, id: string | null) =>
  id ? (state.members.find((m) => m.id === id)?.name ?? "Someone who left") : "—";

/** DEMO: switch who you're signed in as, to try each role. Not part of the real product. */
export const switchCurrentAdmin = (id: string) => {
  const state = readTeam();
  saveTeam({
    currentId: id,
    members: state.members.map((m) =>
      m.id === id ? { ...m, lastActiveAt: new Date().toISOString() } : m,
    ),
  });
};
export const resetTeam = () => writeJson(KEY, null);

/* ── Guards (pure, so they're easy to test and to repeat on the server later) ── */
const activeOwners = (state: TeamState) =>
  state.members.filter((m) => m.role === "owner" && m.status === "active");
const isLastOwner = (state: TeamState, m: TeamMember) =>
  m.role === "owner" && m.status === "active" && activeOwners(state).length <= 1;
export const normalEmail = (email: string) => email.trim().toLowerCase();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type InviteInput = { name: string; email: string; role: Role };

export function inviteError(state: TeamState, input: InviteInput): string | null {
  if (!input.name.trim()) return "Add their name.";
  if (!EMAIL.test(input.email.trim())) return "Enter a valid email address.";
  const email = normalEmail(input.email);
  const existing = state.members.find((m) => normalEmail(m.email) === email);
  if (existing)
    return `${existing.name} already uses this email${existing.status === "deactivated" ? " (deactivated, reactivate them instead)" : ""}.`;
  if (!roles.includes(input.role)) return "Pick a role.";
  return null;
}

export function roleChangeError(
  state: TeamState,
  actorId: string,
  targetId: string,
  role: Role,
): string | null {
  const target = state.members.find((m) => m.id === targetId);
  if (!target) return "We couldn't find this person.";
  if (target.role === role) return "They already have this role.";
  if (targetId === actorId) return "You can't change your own role. Ask another owner.";
  if (isLastOwner(state, target))
    return "There must always be at least one active owner. Make someone else an owner first.";
  return null;
}

export function deactivateError(
  state: TeamState,
  actorId: string,
  targetId: string,
): string | null {
  const target = state.members.find((m) => m.id === targetId);
  if (!target) return "We couldn't find this person.";
  if (target.status === "deactivated") return "They're already deactivated.";
  if (targetId === actorId) return "You can't deactivate yourself.";
  if (isLastOwner(state, target)) return "There must always be at least one active owner.";
  return null;
}

export function reactivateError(state: TeamState, targetId: string): string | null {
  const target = state.members.find((m) => m.id === targetId);
  if (!target) return "We couldn't find this person.";
  if (target.status !== "deactivated") return "They aren't deactivated.";
  return null;
}

export function acceptInviteError(state: TeamState, targetId: string): string | null {
  const target = state.members.find((m) => m.id === targetId);
  if (!target) return "We couldn't find this person.";
  if (target.status !== "invited") return "This invite isn't waiting.";
  return null;
}

/* ── Actions (each checks the guard, saves, and writes to the audit log) ── */
export type TeamResult = { ok: true; member: TeamMember } | { ok: false; error: string };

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

export function inviteMember(input: InviteInput): TeamResult {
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
export function acceptInvite(id: string): TeamResult {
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

export function changeRole(id: string, role: Role, reason?: string): TeamResult {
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

export function deactivateMember(id: string, reason?: string): TeamResult {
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
export function reactivateMember(id: string, reason?: string): TeamResult {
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
    acceptInvite: status === "invited",
    cancelInvite: status === "invited" && !deactivateError(state, actorId, targetId),
    deactivate: status === "active" && !deactivateError(state, actorId, targetId),
    reactivate: status === "deactivated",
  };
}

/** DEMO: there's no email yet, so this only records that the invite was sent again. */
export function resendInvite(id: string): TeamResult {
  const state = readTeam();
  if (!can(memberOf(state), "team")) return notAllowed();
  const error = acceptInviteError(state, id);
  if (error) return { ok: false, error };
  const member = state.members.find((m) => m.id === id)!;
  log(member, "resend-invite", `Sent ${member.name}'s invite again to ${member.email}`);
  return { ok: true, member };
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
