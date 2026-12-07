// SERVER ONLY. Service-role client for admin writes inside createServerFn handlers.
// Never import this from a component or a route's client code. Bypasses RLS.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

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
 * Bearer token, attached by the function middleware in src/start.ts) that the caller has the
 * 'admin' role; throws a 401/403 error otherwise. Must be called inside a server function.
 */
export async function adminClient() {
  const { getRequest } = await import("@tanstack/react-start/server");
  const { requireAdmin } = await import("@/lib/db/auth-server");
  await requireAdmin(getRequest());
  return serviceClient();
}
