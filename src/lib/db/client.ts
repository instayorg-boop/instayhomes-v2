// Browser-safe Supabase client (publishable key, subject to RLS). The session is persisted and
// refreshed in the browser only; on the server the client stays stateless.
import { createClient } from "@supabase/supabase-js";
import { deviceClockFetch } from "@/lib/db/device-clock";
import type { Database } from "@/lib/db/types";

const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;
const isBrowser = typeof window !== "undefined";

export const supabase = createClient<Database>(url ?? "http://localhost", key ?? "missing-key", {
  ...(isBrowser ? { global: { fetch: deviceClockFetch } } : {}),
  auth: {
    persistSession: isBrowser,
    autoRefreshToken: isBrowser,
    detectSessionInUrl: isBrowser,
  },
});
export const dbConfigured = Boolean(url && key);
