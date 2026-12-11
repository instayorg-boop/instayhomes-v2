// Team members and roles, stored in team_members. Every function is a createServerFn handler:
// reading needs an admin; every change needs an ACTIVE member whose role has the "team" permission
// (requirePermission, checked against the database row of the verified user). The demo's guards
// (src/lib/team-core.ts) run here too, so the rules hold even if the UI is bypassed.
// An invited person becomes an admin when they confirm that email (database trigger
// link_team_invite); inviting someone who already has a confirmed account links them straight away.
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Tables } from "@/lib/db/types";
import {
  activeOwners,
  deactivateError,
  inviteError,
  isRole,
  normalEmail,
  reactivateError,
  roleChangeError,
  roleLabel,
  roles,
  type MemberStatus,
  type Role,
  type TeamMember,
  type TeamResult,
  type TeamState,
} from "@/lib/team-core";

const fail = (error: string): TeamResult => ({ ok: false, error });

/** team_members row -> what the UI uses. */
export const toTeamMember = (r: Tables<"team_members">): TeamMember => ({
  id: r.id,
  name: r.name,
  email: r.email,
  role: isRole(r.role) ? r.role : "support",
  status: r.status as MemberStatus,
  invitedAt: r.invited_at,
  invitedBy: r.invited_by,
  lastActiveAt: r.last_active_at,
  userId: r.user_id,
});

/** Only touch last_active_at when it is older than this, so every page load is not a write. */
export const ACTIVE_TOUCH_MS = 5 * 60_000;
export const shouldTouchActive = (last: string | null, now = Date.now()) =>
  !last || now - Date.parse(last) > ACTIVE_TOUCH_MS;

const text = (max: number) => z.string().trim().min(1).max(max);
const reasonField = z.string().trim().max(1000).nullish();
const roleField = z.enum(roles as [Role, ...Role[]]);

type Db = Awaited<ReturnType<typeof import("@/lib/db/service.server").adminClient>>;

async function loadState(sb: Db, currentId: string): Promise<TeamState> {
  const { data, error } = await sb.from("team_members").select("*").order("invited_at");
  if (error) throw new Error(error.message);
  return { currentId, members: (data ?? []).map(toTeamMember) };
}

/** A caller who may manage the team, plus the service client and the current team state. */
const teamManager = createServerOnlyFn(async () => {
  const { getRequest } = await import("@tanstack/react-start/server");
  const { requirePermission } = await import("@/lib/db/auth.server");
  const { asAdmin } = await import("@/lib/db/service.server");
  const { user, member } = await requirePermission(getRequest(), "team");
  // asAdmin ties the client to the verified user, so insertAudit names the real actor.
  const sb = asAdmin(user);
  return { user, me: member, sb, state: await loadState(sb, member.id) };
});

async function log(
  audited: Db,
  m: Pick<TeamMember, "id" | "name">,
  action: string,
  summary: string,
  reason?: string | null,
) {
  const { insertAudit } = await import("@/lib/db/audit");
  try {
    await insertAudit(audited, {
      area: "team",
      entityId: m.id,
      entityLabel: m.name,
      action,
      summary,
      reason,
    });
  } catch (e) {
    // The change is already saved; do not report it as failed.
    console.error("audit_log insert failed", e instanceof Error ? e.message : e);
  }
}

/** The auth user id of a CONFIRMED account with this email, or null (scans users page by page). */
export async function confirmedUserIdByEmail(sb: Db, email: string): Promise<string | null> {
  const wanted = normalEmail(email);
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(error.message);
    const hit = data.users.find((u) => u.email?.toLowerCase() === wanted && u.email_confirmed_at);
    if (hit) return hit.id;
    if (data.users.length < 1000) return null;
  }
  return null;
}

const grantAdmin = async (sb: Db, userId: string) => {
  const { error } = await sb
    .from("user_roles")
    .upsert({ user_id: userId, role: "admin" }, { onConflict: "user_id,role" });
  if (error) throw new Error(error.message);
};

/** After a change that could remove an owner: if none is left active, put it back. */
async function ownerStillThere(sb: Db, undo: () => Promise<unknown>): Promise<boolean> {
  const { data, error } = await sb
    .from("team_members")
    .select("id, role, status, name, email, invited_at, invited_by, last_active_at, user_id");
  if (error) throw new Error(error.message);
  const state: TeamState = { currentId: "", members: (data ?? []).map(toTeamMember) };
  if (activeOwners(state).length > 0) return true;
  await undo();
  return false;
}

/* ── Read: the team and who I am (any admin; the UI hides what the role can't do) ── */
export const fetchTeamFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<TeamState> => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const { requireAdmin, findTeamMember } = await import("@/lib/db/auth.server");
    const { serviceClient } = await import("@/lib/db/service.server");
    const user = await requireAdmin(getRequest());
    const me = await findTeamMember(user.id);
    return loadState(serviceClient(), me?.id ?? "");
  },
);

/** Marks the signed-in team member as active now (at most every few minutes). */
export const touchActiveFn = createServerFn({ method: "POST" }).handler(async () => {
  const { getRequest } = await import("@tanstack/react-start/server");
  const { requireAdmin } = await import("@/lib/db/auth.server");
  const { serviceClient } = await import("@/lib/db/service.server");
  const user = await requireAdmin(getRequest());
  const sb = serviceClient();
  const { data, error } = await sb
    .from("team_members")
    .select("id, last_active_at, status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || data.status !== "active" || !shouldTouchActive(data.last_active_at))
    return { ok: true as const };
  const { error: e2 } = await sb
    .from("team_members")
    .update({ last_active_at: new Date().toISOString() })
    .eq("id", data.id);
  if (e2) throw new Error(e2.message);
  return { ok: true as const };
});

/* ── Invite ── */
export const inviteMemberFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: text(120), email: text(254), role: roleField }))
  .handler(async ({ data }): Promise<TeamResult> => {
    const { me, sb, state } = await teamManager();
    const error = inviteError(state, data);
    if (error) return fail(error);
    const email = data.email.trim();
    // Already has a confirmed account: link and activate now. Otherwise they join on first confirmed sign-in.
    const userId = await confirmedUserIdByEmail(sb, email);
    const { data: row, error: e1 } = await sb
      .from("team_members")
      .insert({
        name: data.name.trim(),
        email,
        role: data.role,
        status: userId ? "active" : "invited",
        user_id: userId,
        invited_by: me.id,
      })
      .select("*")
      .single();
    if (e1) {
      if (e1.code === "23505") return fail("This email or account is already on the team.");
      throw new Error(e1.message);
    }
    if (userId) {
      try {
        await grantAdmin(sb, userId);
      } catch (e) {
        await sb.from("team_members").delete().eq("id", row.id);
        throw e;
      }
    }
    const member = toTeamMember(row);
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const { sendInviteEmail } = await import("@/lib/db/invite-email.server");
    const emailed = await sendInviteEmail({
      memberId: member.id,
      origin: new URL(request.url).origin,
      mode: userId ? "login" : "signup",
      authorization: request.headers.get("authorization") ?? "",
    });
    await log(
      sb,
      member,
      "invite",
      `Invited ${member.name} (${member.email}) as ${roleLabel[member.role]}${userId ? ", already has an account so they are active" : ""}${emailed.ok ? ", email accepted by Resend" : ", invite email delivery failed"}`,
    );
    const warning = emailed.ok
      ? undefined
      : userId
        ? `They were added to the team, but the notification email could not be sent. Ask them to sign in with this email address. ${emailed.error}`
        : `The invite is saved, but its email could not be sent. Check the send-team-invite Edge Function configuration, then use Resend invite. ${emailed.error}`;
    return { ok: true, member, ...(warning ? { warning } : {}) };
  });

/* ── Change role ── */
export const changeRoleFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: text(100), role: roleField, reason: reasonField }))
  .handler(async ({ data }): Promise<TeamResult> => {
    const { me, sb, state } = await teamManager();
    const error = roleChangeError(state, me.id, data.id, data.role);
    if (error) return fail(error);
    const before = state.members.find((m) => m.id === data.id)!;
    const { data: row, error: e1 } = await sb
      .from("team_members")
      .update({ role: data.role })
      .eq("id", data.id)
      .select("*")
      .single();
    if (e1) throw new Error(e1.message);
    const ok = await ownerStillThere(sb, async () => {
      await sb.from("team_members").update({ role: before.role }).eq("id", data.id);
    });
    if (!ok) return fail("There must always be at least one active owner.");
    const member = toTeamMember(row);
    await log(
      sb,
      member,
      "change-role",
      `Changed ${member.name}'s role from ${roleLabel[before.role]} to ${roleLabel[member.role]}`,
      data.reason,
    );
    return { ok: true, member };
  });

/* ── Deactivate / reactivate (the database trigger adds or removes the admin role) ── */
export const deactivateMemberFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: text(100), reason: reasonField }))
  .handler(async ({ data }): Promise<TeamResult> => {
    const { me, sb, state } = await teamManager();
    const error = deactivateError(state, me.id, data.id);
    if (error) return fail(error);
    const before = state.members.find((m) => m.id === data.id)!;
    const { data: row, error: e1 } = await sb
      .from("team_members")
      .update({ status: "deactivated" })
      .eq("id", data.id)
      .select("*")
      .single();
    if (e1) throw new Error(e1.message);
    const ok = await ownerStillThere(sb, async () => {
      await sb.from("team_members").update({ status: before.status }).eq("id", data.id);
    });
    if (!ok) return fail("There must always be at least one active owner.");
    const member = toTeamMember(row);
    await log(
      sb,
      member,
      "deactivate",
      before.status === "invited"
        ? `Cancelled ${member.name}'s invite`
        : `Deactivated ${member.name}`,
      data.reason,
    );
    return { ok: true, member };
  });

export const reactivateMemberFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: text(100), reason: reasonField }))
  .handler(async ({ data }): Promise<TeamResult> => {
    const { sb, state } = await teamManager();
    const error = reactivateError(state, data.id);
    if (error) return fail(error);
    const before = state.members.find((m) => m.id === data.id)!;
    // Linked people go straight back to active (the trigger restores admin). Someone who never
    // signed in goes back to waiting, unless a confirmed account with that email exists by now.
    let userId = before.userId ?? null;
    if (!userId) userId = await confirmedUserIdByEmail(sb, before.email);
    const { data: row, error: e1 } = await sb
      .from("team_members")
      .update(userId ? { status: "active", user_id: userId } : { status: "invited" })
      .eq("id", data.id)
      .select("*")
      .single();
    if (e1) {
      if (e1.code === "23505") return fail("That account is already linked to someone else.");
      throw new Error(e1.message);
    }
    // The trigger only restores the role for people already linked; do it here for a fresh link.
    if (userId) await grantAdmin(sb, userId);
    const member = toTeamMember(row);
    await log(
      sb,
      member,
      "reactivate",
      member.status === "active"
        ? `Reactivated ${member.name}`
        : `Restored ${member.name}'s invite`,
      data.reason,
    );
    return { ok: true, member };
  });

/* ── Resend the invite email ── */
export const resendInviteFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: text(100) }))
  .handler(async ({ data }): Promise<TeamResult> => {
    const { sb, state } = await teamManager();
    const target = state.members.find((m) => m.id === data.id);
    if (!target) return fail("We couldn't find this person.");
    if (target.status !== "invited") return fail("This invite isn't waiting.");
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const { sendInviteEmail } = await import("@/lib/db/invite-email.server");
    const emailed = await sendInviteEmail({
      memberId: target.id,
      origin: new URL(request.url).origin,
      mode: "signup",
      authorization: request.headers.get("authorization") ?? "",
    });
    if (!emailed.ok)
      return fail(
        `The invite is still waiting, but its email could not be sent. Check the send-team-invite Edge Function configuration and try again. ${emailed.error}`,
      );
    await log(sb, target, "resend-invite", `Resent the invite email to ${target.email}`);
    return { ok: true, member: target };
  });
