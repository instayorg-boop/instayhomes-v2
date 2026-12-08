// Landlords in the database. The pure row <-> Landlord mapping lives here, and the admin reads and
// writes are createServerFn handlers on the service-role client behind the admin guard. The
// verifier (verified_by) and the note author come from the verified request, never from client
// input. The UI-facing wrapper (client cache, labels, helpers) is src/lib/admin-landlords.ts.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  verificationMissing,
  type Landlord,
  type LandlordNote,
  type Verification,
  type VerificationChecks,
} from "@/lib/admin-landlords";
import {
  adminActor,
  maybe,
  must,
  ok,
  type LandlordNoteRow,
  type LandlordRow,
} from "@/lib/db/admin-actor.server";

/* ── Row <-> Landlord (pure; the demo's `name` is the table's `first_name`) ── */
const VERIFICATIONS: Verification[] = ["unverified", "pending", "verified"];
const asVerification = (v: string): Verification =>
  VERIFICATIONS.includes(v as Verification) ? (v as Verification) : "unverified";

export const landlordFromRow = (r: LandlordRow): Landlord => ({
  id: r.id,
  name: r.first_name,
  photo: r.photo,
  phone: r.phone,
  whatsapp: r.whatsapp,
  email: r.email,
  verification: asVerification(r.verification),
  checks: { id: r.check_id, ownership: r.check_ownership, visited: r.check_visited },
  verifiedAt: r.verified_at,
  verifiedBy: r.verified_by,
  active: r.active,
  deactivatedAt: r.deactivated_at,
  deactivatedReason: r.deactivated_reason,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export const noteFromRow = (r: LandlordNoteRow): LandlordNote => ({
  id: r.id,
  landlordId: r.landlord_id,
  body: r.body,
  by: r.by_name,
  at: r.created_at,
});

/** The editable contact fields as table columns. */
export const contactToRow = (i: LandlordFields) => ({
  first_name: i.name,
  photo: i.photo,
  phone: i.phone,
  whatsapp: i.whatsapp,
  email: i.email,
});

/**
 * What a verification change writes. verified_at/verified_by are set when the landlord BECOMES
 * verified (by `verifier`, the verified admin) and cleared when they stop being verified.
 */
export function verificationPatch(
  current: Pick<Landlord, "verification" | "verifiedAt" | "verifiedBy">,
  verification: Verification,
  checks: VerificationChecks,
  verifier: string,
  now: string,
) {
  const becomes = verification === "verified" && current.verification !== "verified";
  return {
    verification,
    check_id: checks.id,
    check_ownership: checks.ownership,
    check_visited: checks.visited,
    verified_at: verification !== "verified" ? null : becomes ? now : current.verifiedAt,
    verified_by: verification !== "verified" ? null : becomes ? verifier : current.verifiedBy,
  };
}

/* ── Input ── */
const text = (max: number) => z.string().trim().max(max);
const fields = {
  name: text(120).min(1),
  phone: text(40),
  whatsapp: text(40),
  email: text(200),
  // An uploaded picture's link, or "" for none.
  photo: text(1000).regex(/^(https?:\/\/\S+)?$/, "Upload the photo first."),
};
const fieldsSchema = z.object(fields);
export type LandlordFields = z.infer<typeof fieldsSchema>;

const idSchema = z.string().trim().min(1).max(100);
const createSchema = z.object({ id: idSchema, ...fields });
const updateSchema = z.object({ id: idSchema, ...fields });
const verificationSchema = z.object({
  id: idSchema,
  verification: z.enum(["unverified", "pending", "verified"]),
  checks: z.object({ id: z.boolean(), ownership: z.boolean(), visited: z.boolean() }),
});
const activeSchema = z.object({ id: idSchema, active: z.boolean(), reason: text(500) });
const noteSchema = z.object({ id: idSchema, body: text(4000).min(1) });

export type LandlordBundle = { landlords: Landlord[]; notes: LandlordNote[] };

/* ── Server functions ── */
/** Every landlord, oldest first, and all notes (the admin page shows them in the drawer). */
export const fetchAdminLandlords = createServerFn({ method: "GET" }).handler(
  async (): Promise<LandlordBundle> => {
    const { db } = await adminActor(["landlords", "listings", "reports"]);
    const [landlords, notes] = await Promise.all([
      db.from("landlords").select("*").order("created_at", { ascending: true }),
      db.from("landlord_notes").select("*").order("created_at", { ascending: true }),
    ]);
    return {
      landlords: must(landlords).map(landlordFromRow),
      notes: must(notes).map(noteFromRow),
    };
  },
);

export const createLandlordFn = createServerFn({ method: "POST" })
  .inputValidator(createSchema)
  .handler(async ({ data }): Promise<Landlord> => {
    const { db } = await adminActor("landlords");
    const { id, ...input } = data;
    const row = must(
      await db
        .from("landlords")
        .insert({ id, ...contactToRow(input) })
        .select("*")
        .single(),
    );
    return landlordFromRow(row);
  });

export const updateLandlordFn = createServerFn({ method: "POST" })
  .inputValidator(updateSchema)
  .handler(async ({ data }): Promise<Landlord> => {
    const { db } = await adminActor("landlords");
    const { id, ...input } = data;
    const row = must(
      await db.from("landlords").update(contactToRow(input)).eq("id", id).select("*").single(),
    );
    return landlordFromRow(row);
  });

/** Saves the checks and status. "verified" needs the NRC and ownership checks (re-checked here). */
export const setVerificationFn = createServerFn({ method: "POST" })
  .inputValidator(verificationSchema)
  .handler(async ({ data }): Promise<{ problems: string[]; landlord: Landlord | null }> => {
    const { db, name } = await adminActor("landlords");
    const missing = data.verification === "verified" ? verificationMissing(data.checks) : [];
    if (missing.length) return { problems: missing, landlord: null };
    const row = maybe(await db.from("landlords").select("*").eq("id", data.id).maybeSingle());
    if (!row) return { problems: ["Landlord not found"], landlord: null };
    const patch = verificationPatch(
      landlordFromRow(row),
      data.verification,
      data.checks,
      name,
      new Date().toISOString(),
    );
    const next = must(
      await db.from("landlords").update(patch).eq("id", data.id).select("*").single(),
    );
    return { problems: [], landlord: landlordFromRow(next) };
  });

/**
 * Deactivates or reactivates, with the reason. Hiding the landlord's live listings is a separate
 * call to `hideLandlordListingsFn` (src/lib/db/listings.ts, driven by `hideListingsOfLandlord`),
 * so the admin can choose, and there is a single implementation of it.
 */
export const setLandlordActiveFn = createServerFn({ method: "POST" })
  .inputValidator(activeSchema)
  .handler(async ({ data }): Promise<Landlord> => {
    const { db } = await adminActor("landlords");
    if (!data.active && !data.reason) throw new Error("Add a reason.");
    const patch = data.active
      ? { active: true, deactivated_at: null, deactivated_reason: null }
      : {
          active: false,
          deactivated_at: new Date().toISOString(),
          deactivated_reason: data.reason,
        };
    const row = must(
      await db.from("landlords").update(patch).eq("id", data.id).select("*").single(),
    );
    return landlordFromRow(row);
  });

/** Adds a note by the verified admin; returns the note and the landlord (updated_at moves). */
export const addLandlordNoteFn = createServerFn({ method: "POST" })
  .inputValidator(noteSchema)
  .handler(async ({ data }): Promise<{ note: LandlordNote; landlord: Landlord }> => {
    const { db, name, teamMemberId, userId } = await adminActor("landlords");
    const note = must(
      await db
        .from("landlord_notes")
        .insert({
          landlord_id: data.id,
          body: data.body,
          by_name: name,
          by_id: teamMemberId ?? userId,
        })
        .select("*")
        .single(),
    );
    // Touch the landlord so "last updated" moves, as the demo does.
    ok(
      await db.from("landlords").update({ updated_at: new Date().toISOString() }).eq("id", data.id),
    );
    const landlord = must(await db.from("landlords").select("*").eq("id", data.id).single());
    return { note: noteFromRow(note), landlord: landlordFromRow(landlord) };
  });
