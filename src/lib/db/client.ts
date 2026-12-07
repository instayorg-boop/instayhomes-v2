// Browser-safe Supabase client (publishable key, subject to RLS: public read only).
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;

export const supabase = createClient<Database>(url ?? "http://localhost", key ?? "missing-key", {
  auth: { persistSession: false },
});
export const dbConfigured = Boolean(url && key);
