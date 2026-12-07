// SERVER ONLY. Verifies the caller of a server function from its Authorization: Bearer token.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import { parseBearer } from "@/lib/auth-core";
import { can, isRole, type Permission, type Role, type MemberStatus } from "@/lib/team-core";
import { supabaseUrl } from "@/lib/db/env.server";

export type AuthedUser = { id: string; email: string | null };

/** A Response subclass-like error: has `statusCode` so the error middleware rethrows it as is. */
export class AuthError extends Error {
  readonly statusCode: number;
  constructor(statusCode: 401 | 403, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

function anonClient() {
  const url = supabaseUrl();
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Supabase URL and publishable key must be set on the server");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function requireUser(request: Request): Promise<AuthedUser> {
  const token = parseBearer(request.headers.get("authorization"));
  if (!token) throw new AuthError(401, "Sign in required.");
  const { data, error } = await anonClient().auth.getUser(token);
  if (error || !data.user) throw new AuthError(401, "Your session is invalid or expired.");
  return { id: data.user.id, email: data.user.email ?? null };
}

export async function requireAdmin(request: Request): Promise<AuthedUser> {
  const user = await requireUser(request);
  const { serviceClient } = await import("@/lib/db/service.server");
  const { data, error } = await serviceClient()
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new AuthError(403, "Admin access required.");
  return user;
}

export type VerifiedMember = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: MemberStatus;
};

/** The signed-in user's team_members row (service role), or null when they have none. */
export async function findTeamMember(userId: string): Promise<VerifiedMember | null> {
  const { serviceClient } = await import("@/lib/db/service.server");
  const { data, error } = await serviceClient()
    .from("team_members")
    .select("id, name, email, role, status")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || !isRole(data.role)) return null;
  return {
    id: data.id,
    name: data.name,
    email: data.email,
    role: data.role,
    status: data.status as MemberStatus,
  };
}

/**
 * Admin AND an active team member whose role grants `permission` (or ANY of them, when an array
 * is given). The role comes from the database row of the verified user, never from the request.
 * An admin with no team_members row is denied. Throws 401/403 otherwise.
 */
export async function requirePermission(
  request: Request,
  permission: Permission | readonly Permission[],
): Promise<{ user: AuthedUser; member: VerifiedMember }> {
  const user = await requireAdmin(request);
  const member = await findTeamMember(user.id);
  const wanted = Array.isArray(permission) ? permission : [permission as Permission];
  if (!member || !wanted.some((p) => can(member, p)))
    throw new AuthError(403, "You don't have permission to do this.");
  return { user, member };
}

/** Like requireUser, but a missing or invalid token means "guest" (null) instead of an error. */
export async function getOptionalUser(request: Request): Promise<AuthedUser | null> {
  const token = parseBearer(request.headers.get("authorization"));
  if (!token) return null;
  const { data, error } = await anonClient().auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}
