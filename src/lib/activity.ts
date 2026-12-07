// What a student has done: saved homes, landlords messaged, reports and Money-back Promise
// requests. DEMO: kept in this browser. Each belongs in the database, tied to the account.
import { readJson, useJson, writeJson } from "@/lib/store";

/* ── Saved homes (work without an account) ── */
const SAVED_KEY = "instayhomes-saved-demo";
const noIds: string[] = [];

export const useSavedIds = () => useJson<string[]>(SAVED_KEY, noIds);

export function toggleSaved(homeId: string) {
  const ids = readJson<string[]>(SAVED_KEY, []);
  writeJson(SAVED_KEY, ids.includes(homeId) ? ids.filter((id) => id !== homeId) : [homeId, ...ids]);
}

export function removeSaved(homeId: string) {
  writeJson(
    SAVED_KEY,
    readJson<string[]>(SAVED_KEY, []).filter((id) => id !== homeId),
  );
}

/* ── Landlords messaged ── */
export type Contacted = { homeId: string; roomId?: string | undefined; at: number };
const CONTACTS_KEY = "instayhomes-contacts-demo";
const noContacts: Contacted[] = [];

export const useContacted = () => useJson<Contacted[]>(CONTACTS_KEY, noContacts);

export function recordContact(homeId: string, roomId?: string) {
  const rest = readJson<Contacted[]>(CONTACTS_KEY, []).filter((c) => c.homeId !== homeId);
  writeJson(CONTACTS_KEY, [{ homeId, roomId, at: Date.now() }, ...rest]);
}

/* ── Reports about a home ── */
export type Report = { homeId: string; reason: string; details: string; at: number };
const REPORTS_KEY = "instayhomes-reports-demo";

export function addReport(report: Omit<Report, "at">) {
  writeJson(REPORTS_KEY, [{ ...report, at: Date.now() }, ...readJson<Report[]>(REPORTS_KEY, [])]);
}

/* ── Money-back Promise requests ── */
export type ClaimProblem = "fake" | "taken" | "not-as-advertised";
export type ClaimOutcome = "refund" | "credit";
export type ClaimStatus = "received" | "reviewing" | "refunded" | "credited" | "declined";
export type Claim = {
  reference: string;
  homeId: string | null;
  homeName: string;
  problem: ClaimProblem;
  outcome: ClaimOutcome;
  details: string;
  phone: string;
  createdAt: number;
  status: ClaimStatus;
};
const CLAIMS_KEY = "instayhomes-claims-demo";
const noClaims: Claim[] = [];

export const useClaims = () => useJson<Claim[]>(CLAIMS_KEY, noClaims);

export function addClaim(claim: Omit<Claim, "reference" | "createdAt" | "status">): Claim {
  const full: Claim = {
    ...claim,
    reference: `TP-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    createdAt: Date.now(),
    status: "received",
  };
  writeJson(CLAIMS_KEY, [full, ...readJson<Claim[]>(CLAIMS_KEY, [])]);
  return full;
}

/** DEMO: the team moves a request along from the admin side; here it's a dev button. */
export function setClaimStatus(reference: string, status: ClaimStatus) {
  writeJson(
    CLAIMS_KEY,
    readJson<Claim[]>(CLAIMS_KEY, []).map((c) =>
      c.reference === reference ? { ...c, status } : c,
    ),
  );
}

export const problemLabel: Record<ClaimProblem, string> = {
  fake: "It was fake or a scam",
  taken: "It was already taken",
  "not-as-advertised": "It wasn't as advertised",
};

/* ── "Tell me when there are homes near…" ── */
const NOTIFY_KEY = "instayhomes-notify-demo";
const noNotify: Record<string, string> = {};

export const useNotifyRequests = () => useJson<Record<string, string>>(NOTIFY_KEY, noNotify);

export function addNotifyRequest(universityId: string, contact: string) {
  writeJson(NOTIFY_KEY, {
    ...readJson<Record<string, string>>(NOTIFY_KEY, {}),
    [universityId]: contact,
  });
}
