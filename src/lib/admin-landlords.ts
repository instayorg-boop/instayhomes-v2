// DEMO admin data for Landlords, shaped like the future tables (landlords, landlord_notes).
// Kept in this browser only. When the database is connected, swap `useLandlordDb` and the
// actions below for real queries; the pages only use what this file exports.
//
// Verification matches the public site: a "Verified landlord" badge means we checked the
// landlord's NRC and proof they own or manage the home (see src/routes/listing.tsx).
import { readJson, useJson, writeJson } from "@/lib/store";
import { logChange } from "@/lib/admin-audit";
import { getCurrentAdmin } from "@/lib/admin-team";

/* ── Table shapes ── */
export type Verification = "unverified" | "pending" | "verified";
export type VerificationChecks = {
  id: boolean; // NRC or passport seen
  ownership: boolean; // proof they own or manage the home
  visited: boolean; // someone from the team visited in person
};

export type Landlord = {
  id: string;
  name: string;
  phone: string;
  whatsapp: string; // empty when they only take calls
  email: string;
  verification: Verification;
  checks: VerificationChecks;
  verifiedAt: string | null;
  verifiedBy: string | null;
  active: boolean;
  deactivatedAt: string | null;
  deactivatedReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LandlordNote = { id: string; landlordId: string; body: string; by: string; at: string };
export type LandlordDb = { landlords: Landlord[]; notes: LandlordNote[] };

/* ── Labels ── */
export const verificationLabel: Record<Verification, string> = {
  unverified: "Not verified",
  pending: "Checks in progress",
  verified: "Verified landlord",
};
/** StatusPill tone for each status (see admin-ui.tsx). */
export const verificationTone: Record<Verification, string> = {
  verified: "live",
  pending: "expiring",
  unverified: "draft",
};
export const checkLabel: Record<keyof VerificationChecks, string> = {
  id: "NRC or passport checked",
  ownership: "Proof they own or manage the home",
  visited: "Visited in person",
};

/** What still has to be checked before we can show "Verified landlord". */
export function verificationMissing(checks: VerificationChecks): string[] {
  const missing: string[] = [];
  if (!checks.id) missing.push(checkLabel.id);
  if (!checks.ownership) missing.push(checkLabel.ownership);
  return missing;
}

/* ── Sample rows ── */
const none: VerificationChecks = { id: false, ownership: false, visited: false };
const ll = (id: string, name: string, phone: string, p: Partial<Landlord> = {}): Landlord => ({
  id,
  name,
  phone,
  whatsapp: phone,
  email: `${name.split(" ")[0]!.toLowerCase()}.${name.split(" ")[1]?.toLowerCase() ?? "landlord"}@mail.com`,
  verification: "unverified",
  checks: none,
  verifiedAt: null,
  verifiedBy: null,
  active: true,
  deactivatedAt: null,
  deactivatedReason: null,
  createdAt: "2026-08-10T09:00:00Z",
  updatedAt: "2026-08-10T09:00:00Z",
  ...p,
});

function seed(): LandlordDb {
  return {
    landlords: [
      ll("ll-daniel", "Daniel Mwale", "+260 977 120 334", {
        verification: "verified",
        checks: { id: true, ownership: true, visited: true },
        verifiedAt: "2026-08-20T10:00:00Z",
        verifiedBy: "Mwansa K.",
        createdAt: "2026-08-12T09:00:00Z",
        updatedAt: "2026-08-20T10:00:00Z",
      }),
      ll("ll-grace", "Grace Banda", "+260 966 402 118", {
        verification: "verified",
        checks: { id: true, ownership: true, visited: false },
        verifiedAt: "2026-09-04T14:00:00Z",
        verifiedBy: "Chola N.",
        createdAt: "2026-09-01T09:00:00Z",
        updatedAt: "2026-09-04T14:00:00Z",
      }),
      ll("ll-peter", "Peter Chanda", "+260 955 870 221", {
        verification: "pending",
        checks: { id: true, ownership: false, visited: false },
        createdAt: "2026-10-03T09:00:00Z",
        updatedAt: "2026-10-15T11:00:00Z",
      }),
      ll("ll-ruth", "Ruth Phiri", "+260 978 330 905", {
        whatsapp: "",
        email: "",
        createdAt: "2026-11-18T09:00:00Z",
        updatedAt: "2026-11-18T09:00:00Z",
      }),
      ll("ll-joseph", "Joseph Kalaba", "+260 969 551 040", {
        verification: "verified",
        checks: { id: true, ownership: true, visited: true },
        verifiedAt: "2026-09-12T09:00:00Z",
        verifiedBy: "Mwansa K.",
        active: false,
        deactivatedAt: "2026-11-02T08:30:00Z",
        deactivatedReason: "Sold the house. No longer letting to students.",
        createdAt: "2026-08-25T09:00:00Z",
        updatedAt: "2026-11-02T08:30:00Z",
      }),
    ],
    notes: [
      {
        id: "lln-1",
        landlordId: "ll-peter",
        body: "Sent the title deed photo but it's blurry. Asked for a clearer copy on 15 Oct.",
        by: "Chola N.",
        at: "2026-10-15T11:00:00Z",
      },
      {
        id: "lln-2",
        landlordId: "ll-daniel",
        body: "Prefers WhatsApp in the evenings.",
        by: "Bupe S.",
        at: "2026-09-02T17:00:00Z",
      },
    ],
  };
}

const seedDb = seed();

/* ── Store ── */
const KEY = "instayhomes-admin-landlords-demo";
export const useLandlordDb = () => useJson<LandlordDb>(KEY, seedDb);
export const readLandlordDb = () => readJson<LandlordDb>(KEY, seedDb);
const save = (db: LandlordDb) => writeJson(KEY, db);
export const resetLandlordDb = () => writeJson(KEY, null);

export const landlordById = (db: LandlordDb, id: string | null | undefined) =>
  db.landlords.find((l) => l.id === id) ?? null;

const log = (
  l: Pick<Landlord, "id" | "name">,
  action: string,
  summary: string,
  reason: string | null = null,
) => logChange({ area: "landlords", entityId: l.id, entityLabel: l.name, action, summary, reason });

/* ── Actions (each writes to the audit log, area "landlords") ── */
export type LandlordInput = { name: string; phone: string; whatsapp: string; email: string };
const clean = (i: LandlordInput): LandlordInput => ({
  name: i.name.trim(),
  phone: i.phone.trim(),
  whatsapp: i.whatsapp.trim(),
  email: i.email.trim(),
});

export function createLandlord(input: LandlordInput): string {
  const db = readLandlordDb();
  const now = new Date().toISOString();
  const id = `ll-${Date.now().toString(36)}`;
  const l: Landlord = { ...ll(id, "x", ""), ...clean(input), createdAt: now, updatedAt: now };
  db.landlords.push(l);
  save(db);
  log(l, "create", `Added landlord ${l.name}`);
  return id;
}

const fieldName: Record<keyof LandlordInput, string> = {
  name: "name",
  phone: "phone",
  whatsapp: "WhatsApp",
  email: "email",
};

export function updateLandlord(id: string, input: LandlordInput) {
  const db = readLandlordDb();
  const l = landlordById(db, id);
  if (!l) return;
  const next = clean(input);
  const changed = (Object.keys(next) as (keyof LandlordInput)[]).filter((k) => l[k] !== next[k]);
  if (!changed.length) return;
  const summary = `Changed ${changed.map((k) => `${fieldName[k]} from "${l[k] || "none"}" to "${next[k] || "none"}"`).join(", ")}`;
  Object.assign(l, next, { updatedAt: new Date().toISOString() });
  save(db);
  log(l, "update", summary);
}

/** Saves the checks and the status. "verified" needs the NRC and ownership checks. Returns problems, if any. */
export function setVerification(
  id: string,
  verification: Verification,
  checks: VerificationChecks,
  reason: string | null = null,
): string[] {
  const missing = verification === "verified" ? verificationMissing(checks) : [];
  if (missing.length) return missing;
  const db = readLandlordDb();
  const l = landlordById(db, id);
  if (!l) return ["Landlord not found"];
  const now = new Date().toISOString();
  const parts: string[] = [];
  if (l.verification !== verification) parts.push(`status to ${verificationLabel[verification]}`);
  const flips = (Object.keys(checks) as (keyof VerificationChecks)[]).filter(
    (k) => l.checks[k] !== checks[k],
  );
  flips.forEach((k) => parts.push(`${checks[k] ? "ticked" : "unticked"} "${checkLabel[k]}"`));
  if (!parts.length) return [];
  if (verification === "verified" && l.verification !== "verified") {
    l.verifiedAt = now;
    l.verifiedBy = getCurrentAdmin().name;
  }
  if (verification !== "verified") {
    l.verifiedAt = null;
    l.verifiedBy = null;
  }
  Object.assign(l, { verification, checks: { ...checks }, updatedAt: now });
  save(db);
  log(l, "verification", `Verification: ${parts.join(", ")}`, reason);
  return [];
}

export function setLandlordActive(id: string, active: boolean, reason: string) {
  const db = readLandlordDb();
  const l = landlordById(db, id);
  if (!l || l.active === active) return;
  const now = new Date().toISOString();
  Object.assign(l, {
    active,
    deactivatedAt: active ? null : now,
    deactivatedReason: active ? null : reason,
    updatedAt: now,
  });
  save(db);
  log(
    l,
    active ? "reactivate" : "deactivate",
    active ? "Reactivated" : "Deactivated",
    reason || null,
  );
}

export function addLandlordNote(id: string, body: string) {
  const db = readLandlordDb();
  const l = landlordById(db, id);
  if (!l || !body.trim()) return;
  db.notes.push({
    id: `lln-${Date.now()}`,
    landlordId: id,
    body: body.trim(),
    by: getCurrentAdmin().name,
    at: new Date().toISOString(),
  });
  l.updatedAt = new Date().toISOString();
  save(db);
  log(l, "note", "Added a note");
}

/* ── List page helpers ── */
export type LandlordGroup = Verification | "deactivated";
export const landlordGroup = (l: Pick<Landlord, "active" | "verification">): LandlordGroup =>
  l.active ? l.verification : "deactivated";

export type LandlordsSearch = { status?: LandlordGroup; landlord?: string; add?: true };
const groups: LandlordGroup[] = ["unverified", "pending", "verified", "deactivated"];
/** Search params of /admin/landlords: ?status=, ?landlord=<id> (opens the drawer) and ?add=1 (opens "Add a landlord"). */
export function landlordsSearch(s: Record<string, unknown>): LandlordsSearch {
  const out: LandlordsSearch = {};
  if (groups.includes(s["status"] as LandlordGroup)) out.status = s["status"] as LandlordGroup;
  if (typeof s["landlord"] === "string" && s["landlord"]) out.landlord = s["landlord"];
  if (s["add"] === true || s["add"] === "true" || s["add"] === "1" || s["add"] === 1)
    out.add = true;
  return out;
}
