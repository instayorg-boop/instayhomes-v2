// SERVER ONLY. Service-role client for admin writes inside createServerFn handlers.
// Never import this from a component or a route's client code. Bypasses RLS.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

export function serviceClient() {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set on the server");
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
