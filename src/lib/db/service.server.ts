// SERVER ONLY. Service-role client for admin writes inside createServerFn handlers.
// Never import this from a component or a route's client code. Bypasses RLS.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import type { Permission } from "@/lib/team-core";

export function serviceClient() {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key)
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set on the server");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Service-role client for ADMIN writes/reads. Verifies from the current request (Authorization:
 * Bearer token, attached by the function middleware in src/start.ts) that the caller is an admin
 * AND an active team member whose role has `permission` (or any of them, for an array); throws a
 * 401/403 error otherwise. The permission is a required argument so no admin function can skip
 * the check. Must be called inside a server function.
 */
export async function adminClient(permission: Permission | readonly Permission[]) {
  const { getRequest } = await import("@tanstack/react-start/server");
  const { requirePermission } = await import("@/lib/db/auth.server");
  const { user } = await requirePermission(getRequest(), permission);
  return asAdmin(user);
}

/** A service-role client tied to an already VERIFIED admin (so audit rows name them). */
export function asAdmin(user: { id: string; email: string | null }) {
  const sb = serviceClient();
  verifiedAdmins.set(sb, user);
  return sb;
}

// Which verified admin each adminClient() belongs to, so audit rows can name the real actor
// without every caller passing it around (and without trusting anything from the client).
const verifiedAdmins = new WeakMap<object, { id: string; email: string | null }>();
export const adminUserOf = (sb: object) => verifiedAdmins.get(sb) ?? null;
