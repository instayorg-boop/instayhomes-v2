// SERVER ONLY helpers for the admin server functions of landlords and reports.
import type { Tables } from "@/lib/db/types";
import { adminClient } from "@/lib/db/service.server";

export type LandlordRow = Tables<"landlords">;
export type LandlordNoteRow = Tables<"landlord_notes">;
export type HomeReportRow = Tables<"home_reports">;
export type ClaimRow = Tables<"claims">;
export type ReportNoteRow = Tables<"report_notes">;
export type AdminDb = Awaited<ReturnType<typeof adminClient>>;

export const must = <T>(r: { data: T; error: { message: string } | null }): NonNullable<T> => {
  if (r.error) throw new Error(r.error.message);
  return r.data as NonNullable<T>;
};
export const ok = (r: { error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
};
/** Like `must`, for a query that may find nothing (maybeSingle). */
export const maybe = <T>(r: { data: T; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};

export type AdminActor = {
  db: AdminDb;
  userId: string;
  /** The verified admin's display name: team member name, else profile name, else email. */
  name: string;
  /** Their team_members row, if they have one. */
  teamMemberId: string | null;
};

/**
 * The admin-guarded service client plus WHO is calling, taken from the verified request (never
 * from client input). Must run inside a server function.
 */
export async function adminActor(): Promise<AdminActor> {
  const db = await adminClient(); // 401/403 unless the caller has the admin role
  const { getRequest } = await import("@tanstack/react-start/server");
  const { requireUser } = await import("@/lib/db/auth.server");
  const user = await requireUser(getRequest());
  const [member, profile] = await Promise.all([
    db.from("team_members").select("id, name").eq("user_id", user.id).maybeSingle(),
    db.from("profiles").select("name").eq("id", user.id).maybeSingle(),
  ]);
  const name = member.data?.name?.trim() || profile.data?.name?.trim() || user.email || "An admin";
  return { db, userId: user.id, name, teamMemberId: member.data?.id ?? null };
}
