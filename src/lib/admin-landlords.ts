// Admin Landlords. Data lives in Supabase (see src/lib/db/landlords.ts: server functions on the
// service-role client, row mapping; the demo's `name` is the table's `first_name`). This file keeps
// the exported types, labels and pure helpers, plus a small client cache so the pages keep their
// synchronous API: `useLandlordDb()` reads the cache, and every action updates it at once, then
// saves through a server function (in order). The cache is loaded from the database on first use.
// Without Supabase env vars (tests, plain previews) it runs on the sample rows below, in memory.
//
// Verification matches the public site: a "Verified landlord" badge means we checked the
// landlord's NRC and proof they own or manage the home (see src/routes/listing.tsx).
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { dbConfigured } from "@/lib/db/client";
import {
  addLandlordNoteFn,
  createLandlordFn,
  fetchAdminLandlords,
  setLandlordActiveFn,
  setVerificationFn,
  updateLandlordFn,
} from "@/lib/db/landlords";
import { makePersist } from "@/lib/admin-persist";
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

/* ── Client cache ── */
let state: LandlordDb = dbConfigured ? { landlords: [], notes: [] } : seedDb;
let loadStarted = false;
const subs = new Set<() => void>();
const publish = (next: LandlordDb) => {
  state = next;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

/** Replaces one landlord in the cache (or adds it). */
const putLandlord = (l: Landlord) =>
  publish({
    ...state,
    landlords: state.landlords.some((x) => x.id === l.id)
      ? state.landlords.map((x) => (x.id === l.id ? l : x))
      : [...state.landlords, l],
  });

async function reload() {
  try {
    publish(await fetchAdminLandlords());
  } catch (e) {
    console.error("Could not load landlords", e);
    toast.error("Could not load landlords");
  }
}
const persist = makePersist("landlord", reload);

export const useLandlordDb = (): LandlordDb => {
  useEffect(() => {
    if (dbConfigured && !loadStarted) {
      loadStarted = true;
      void reload();
    }
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
};
export const readLandlordDb = (): LandlordDb => state;
/** Back to the stored data (the database, or the sample rows without one). */
export const resetLandlordDb = () => {
  if (dbConfigured) void reload();
  else publish(seedDb);
};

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
  const now = new Date().toISOString();
  const id = `ll-${Date.now().toString(36)}`;
  const c = clean(input);
  const l: Landlord = { ...ll(id, "x", ""), ...c, createdAt: now, updatedAt: now };
  putLandlord(l);
  persist(() => createLandlordFn({ data: { id, ...c } }), putLandlord);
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
  const l = landlordById(state, id);
  if (!l) return;
  const next = clean(input);
  const changed = (Object.keys(next) as (keyof LandlordInput)[]).filter((k) => l[k] !== next[k]);
  if (!changed.length) return;
  const summary = `Changed ${changed.map((k) => `${fieldName[k]} from "${l[k] || "none"}" to "${next[k] || "none"}"`).join(", ")}`;
  const after = { ...l, ...next, updatedAt: new Date().toISOString() };
  putLandlord(after);
  persist(() => updateLandlordFn({ data: { id, ...next } }), putLandlord);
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
  const l = landlordById(state, id);
  if (!l) return ["Landlord not found"];
  const now = new Date().toISOString();
  const parts: string[] = [];
  if (l.verification !== verification) parts.push(`status to ${verificationLabel[verification]}`);
  const flips = (Object.keys(checks) as (keyof VerificationChecks)[]).filter(
    (k) => l.checks[k] !== checks[k],
  );
  flips.forEach((k) => parts.push(`${checks[k] ? "ticked" : "unticked"} "${checkLabel[k]}"`));
  if (!parts.length) return [];
  // Shown at once; the server sets verified_at/verified_by from the verified admin and replaces this.
  const becomes = verification === "verified" && l.verification !== "verified";
  putLandlord({
    ...l,
    verification,
    checks: { ...checks },
    verifiedAt: verification !== "verified" ? null : becomes ? now : l.verifiedAt,
    verifiedBy:
      verification !== "verified" ? null : becomes ? getCurrentAdmin().name : l.verifiedBy,
    updatedAt: now,
  });
  persist(
    () => setVerificationFn({ data: { id, verification, checks } }),
    (r) => {
      if (r.landlord) putLandlord(r.landlord);
      else void reload();
    },
  );
  log(l, "verification", `Verification: ${parts.join(", ")}`, reason);
  return [];
}

export function setLandlordActive(id: string, active: boolean, reason: string) {
  const l = landlordById(state, id);
  if (!l || l.active === active) return;
  const now = new Date().toISOString();
  putLandlord({
    ...l,
    active,
    deactivatedAt: active ? null : now,
    deactivatedReason: active ? null : reason,
    updatedAt: now,
  });
  persist(() => setLandlordActiveFn({ data: { id, active, reason } }), putLandlord);
  log(
    l,
    active ? "reactivate" : "deactivate",
    active ? "Reactivated" : "Deactivated",
    reason || null,
  );
}

export function addLandlordNote(id: string, body: string) {
  const l = landlordById(state, id);
  if (!l || !body.trim()) return;
  const at = new Date().toISOString();
  const temp: LandlordNote = {
    id: `lln-tmp-${Date.now()}`,
    landlordId: id,
    body: body.trim(),
    by: getCurrentAdmin().name,
    at,
  };
  publish({
    landlords: state.landlords.map((x) => (x.id === id ? { ...x, updatedAt: at } : x)),
    notes: [...state.notes, temp],
  });
  persist(
    () => addLandlordNoteFn({ data: { id, body: temp.body } }),
    ({ note, landlord }) =>
      publish({
        landlords: state.landlords.map((x) => (x.id === id ? landlord : x)),
        notes: state.notes.map((n) => (n.id === temp.id ? note : n)),
      }),
  );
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
