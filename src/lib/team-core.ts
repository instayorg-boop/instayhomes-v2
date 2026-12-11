// Pure team rules (no I/O, no React): roles, permissions and the guards that protect owners.
// Shared by the browser UI (src/lib/admin-team.ts) and the server (src/lib/db/team.ts,
// src/lib/db/auth.server.ts), so the same rules run in both places. Tested in src/test/admin-team.test.ts.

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
  /** The auth user once they have signed in; audit rows (`by_id`) carry this id. Null while invited. */
  userId?: string | null;
};

export type TeamState = { members: TeamMember[]; currentId: string };
export const can = (member: Pick<TeamMember, "role" | "status">, permission: Permission) =>
  member.status === "active" && rolePermissions[member.role].includes(permission);

/* ── Guards (pure, so they're easy to test and to repeat on the server later) ── */
export const activeOwners = (state: TeamState) =>
  state.members.filter((m) => m.role === "owner" && m.status === "active");
export const isLastOwner = (state: TeamState, m: TeamMember) =>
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

/** Roles from untrusted input. */
export const isRole = (v: unknown): v is Role => typeof v === "string" && roles.includes(v as Role);

/** Whether this member may use a permission (inactive members may not). */
export const hasPermission = (
  member: Pick<TeamMember, "role" | "status"> | null | undefined,
  permission: Permission,
) => !!member && can(member, permission);

export type TeamResult =
  { ok: true; member: TeamMember; warning?: string } | { ok: false; error: string };
