// SERVER ONLY. Verifies the caller of a server function from its Authorization: Bearer token.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import { parseBearer } from "@/lib/auth-core";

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
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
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
  const { serviceClient } = await import("@/lib/db/server");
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

/** Like requireUser, but a missing or invalid token means "guest" (null) instead of an error. */
export async function getOptionalUser(request: Request): Promise<AuthedUser | null> {
  const token = parseBearer(request.headers.get("authorization"));
  if (!token) return null;
  const { data, error } = await anonClient().auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}
