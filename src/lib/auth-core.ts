// Pure helpers for auth (no I/O), unit tested in src/test/auth.test.ts.
export type AppRole = "student" | "landlord" | "admin";
const ROLES: readonly AppRole[] = ["student", "landlord", "admin"];

/** Keeps only known roles, de-duplicated, from rows like `{ role: string }`. */
export function mapRoles(rows: ReadonlyArray<{ role: unknown }> | null | undefined): AppRole[] {
  const out: AppRole[] = [];
  for (const r of rows ?? []) {
    if (ROLES.includes(r.role as AppRole) && !out.includes(r.role as AppRole)) {
      out.push(r.role as AppRole);
    }
  }
  return out;
}

/** Extracts the token from an `Authorization: Bearer <token>` header value, or null. */
export function parseBearer(header: string | null | undefined): string | null {
  if (!header) return null;
  const m = /^Bearer\s+(\S+)\s*$/i.exec(header);
  return m?.[1] ?? null;
}

/** Same-site path only: must start with a single "/" and not be protocol-relative or contain "\". */
export function safePath(from: unknown): string {
  return typeof from === "string" &&
    from.startsWith("/") &&
    !from.startsWith("//") &&
    !from.includes("\\")
    ? from
    : "/";
}
