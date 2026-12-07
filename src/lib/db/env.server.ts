// SERVER ONLY. Where the server finds its Supabase settings.
/** The project URL on the server. Some hosts refuse secret names that start with SUPABASE_, so
 *  DB_URL is accepted too. The build-time VITE_ value is the last fallback (it is public anyway). */
export function supabaseUrl(): string | undefined {
  return (
    process.env["SUPABASE_URL"] ??
    process.env["DB_URL"] ??
    process.env["VITE_SUPABASE_URL"] ??
    (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)
  );
}

/** The service-role key. Accepted under three names because some hosts refuse secret names that
 *  start with SUPABASE_: SUPABASE_SERVICE_ROLE_KEY, SERVICE_ROLE_KEY or DB_SERVICE_ROLE_KEY. */
export function serviceRoleKey(): string | undefined {
  return (
    process.env["SUPABASE_SERVICE_ROLE_KEY"] ??
    process.env["SERVICE_ROLE_KEY"] ??
    process.env["DB_SERVICE_ROLE_KEY"]
  );
}
