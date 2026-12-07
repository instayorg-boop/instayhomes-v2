// What a student has done: saved homes, landlords messaged, reports and Money-back Promise
// requests. DEMO: kept in this browser. Each belongs in the database, tied to the account.
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { getAuthState, useAuth, whenAuthReady } from "@/lib/auth";
import { supabase } from "@/lib/db/client";
import {
  claimSchema,
  createClaimFn,
  createNotifyRequestFn,
  createReportFn,
  normalizeContact,
  reportSchema,
  setClaimStatusFn,
  toClaim,
} from "@/lib/db/activity";
import {
  applyContact,
  applySaved,
  cleanContacts,
  contactsToUpload,
  mergeContacts,
  mergeSavedIds,
  optimistic,
  partitionMerge,
  toContactItem,
  type ContactItem,
} from "@/lib/saved-core";
import { readJson, useJson, writeJson } from "@/lib/store";

/* ── Saved homes ──
   Signed in: the saved_homes table (own rows, under RLS), cached in a module store.
   Signed out: this browser's localStorage, exactly as before, so guests can still shortlist.
   On sign-in the guest's local list is merged into the account and the local copy cleared. */
const SAVED_KEY = "instayhomes-saved-demo";
const noIds: string[] = [];

type RemoteSaved = { userId: string | null; ids: string[] };
let remote: RemoteSaved = { userId: null, ids: noIds };
const remoteListeners = new Set<() => void>();
const setRemote = (next: RemoteSaved) => {
  remote = next;
  remoteListeners.forEach((l) => l());
};
const subscribeRemote = (l: () => void) => {
  remoteListeners.add(l);
  return () => {
    remoteListeners.delete(l);
  };
};

/** Forget any signed-in user's list (sign-out), so it can never show for the next visitor. */
function resetSaved() {
  if (remote.userId !== null) setRemote({ userId: null, ids: noIds });
}

let syncing: string | null = null;

/** Load this user's saved homes and merge in the guest's local ones. Safe to call repeatedly. */
async function syncSaved(userId: string) {
  if (remote.userId === userId || syncing === userId) return;
  syncing = userId;
  try {
    const { data, error } = await supabase
      .from("saved_homes")
      .select("listing_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    if (getAuthState().user?.id !== userId) return;
    let ids = mergeSavedIds(
      (data ?? []).map((r) => r.listing_id),
      [],
    );
    const local = mergeSavedIds([], readJson<unknown[]>(SAVED_KEY, []));
    if (local.length) {
      // Per id, so one listing that no longer exists (FK failure) cannot sink the rest.
      const results = await Promise.all(
        local.map(async (id) => ({
          id,
          error: (
            await supabase
              .from("saved_homes")
              .upsert(
                { user_id: userId, listing_id: id },
                { onConflict: "user_id,listing_id", ignoreDuplicates: true },
              )
          ).error,
        })),
      );
      const { merged, retry } = partitionMerge(results);
      ids = mergeSavedIds(ids, merged);
      if (getAuthState().user?.id !== userId) return;
      writeJson(SAVED_KEY, retry.length ? retry : null);
    }
    setRemote({ userId, ids });
  } catch {
    // Keep the local copy; the next load tries again. Show the account's list as empty meanwhile.
    if (getAuthState().user?.id === userId) setRemote({ userId, ids: noIds });
  } finally {
    syncing = null;
  }
}

export function useSavedIds(): string[] {
  const { status, user } = useAuth();
  const local = useJson<string[]>(SAVED_KEY, noIds);
  const cached = useSyncExternalStore(
    subscribeRemote,
    () => remote,
    () => remote,
  );
  const userId = user?.id ?? null;
  useEffect(() => {
    if (status === "signedIn" && userId) void syncSaved(userId);
    else if (status === "signedOut") resetSaved();
  }, [status, userId]);
  if (status === "signedIn" && userId) return cached.userId === userId ? cached.ids : noIds;
  return local;
}

function setSaved(homeId: string, saved: boolean) {
  const { status, user } = getAuthState();
  if (status !== "signedIn" || !user) {
    writeJson(SAVED_KEY, applySaved(readJson<string[]>(SAVED_KEY, []), homeId, saved));
    return;
  }
  const userId = user.id;
  const mine = () => (remote.userId === userId ? remote.ids : noIds);
  void optimistic(
    () => setRemote({ userId, ids: applySaved(mine(), homeId, saved) }),
    async () =>
      saved
        ? (
            await supabase
              .from("saved_homes")
              .upsert(
                { user_id: userId, listing_id: homeId },
                { onConflict: "user_id,listing_id", ignoreDuplicates: true },
              )
          ).error
        : (
            await supabase
              .from("saved_homes")
              .delete()
              .eq("user_id", userId)
              .eq("listing_id", homeId)
          ).error,
    () => {
      if (remote.userId === userId) setRemote({ userId, ids: applySaved(mine(), homeId, !saved) });
    },
  ).then((message) => {
    if (message) toast.error(saved ? "Couldn't save this home" : "Couldn't remove this home");
  });
}

export function toggleSaved(homeId: string) {
  const { status, user } = getAuthState();
  const current =
    status === "signedIn" && user
      ? remote.userId === user.id
        ? remote.ids
        : noIds
      : readJson<string[]>(SAVED_KEY, []);
  setSaved(homeId, !current.includes(homeId));
}

export function removeSaved(homeId: string) {
  setSaved(homeId, false);
}

/* ── Landlords messaged ──
 * Signed in: rows in contact_events under RLS (one per listing, newest first), optimistic with
 * rollback; guest contacts in this browser are merged in on sign-in. Signed out: localStorage. */
export type Contacted = ContactItem;
const CONTACTS_KEY = "instayhomes-contacts-demo";
const noContacts: Contacted[] = [];

/** A per-user list kept in module state and loaded lazily for the signed-in user. */
function remoteStore<T>(load: (userId: string) => Promise<T[]>) {
  type S = { userId: string | null; items: T[] };
  let state: S = { userId: null, items: [] };
  let run = 0;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  return {
    subscribe(l: () => void) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    get: () => state,
    set(items: T[]) {
      state = { ...state, items };
      emit();
    },
    /** Switch to this user (null = signed out) and load their rows once. */
    async activate(userId: string | null, force = false) {
      if (state.userId === userId && !force) return;
      const mine = ++run;
      if (state.userId !== userId) {
        state = { userId, items: [] };
        emit();
      }
      if (!userId) return;
      let items: T[] = state.items;
      try {
        items = await load(userId);
      } catch (e) {
        console.warn("Could not load your activity", e);
      }
      if (mine !== run) return;
      state = { userId, items };
      emit();
    },
  };
}

function useRemote<T>(store: ReturnType<typeof remoteStore<T>>, userId: string | null): T[] {
  useEffect(() => {
    void store.activate(userId);
  }, [store, userId]);
  const s = useSyncExternalStore(store.subscribe, store.get, store.get);
  return s.userId === userId && userId ? s.items : (noItems as T[]);
}
const noItems: never[] = [];

function upsertContact(userId: string, c: Contacted) {
  return supabase.from("contact_events").upsert({
    user_id: userId,
    listing_id: c.homeId,
    room_id: c.roomId ?? null,
    created_at: new Date(c.at).toISOString(),
  });
}

async function loadContacts(userId: string): Promise<Contacted[]> {
  const { data, error } = await supabase
    .from("contact_events")
    .select("listing_id, room_id, created_at")
    .eq("user_id", userId) // admins can read every row under RLS: always filter to my own
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const remote = (data ?? []).map(toContactItem);

  const guest = readJson<unknown[]>(CONTACTS_KEY, []);
  if (!guest.length) return remote;
  const up = contactsToUpload(remote, guest);
  const results = await Promise.all(
    up.map(async (c) => ({ id: c.homeId, error: (await upsertContact(userId, c)).error })),
  );
  const { merged, retry } = partitionMerge(results);
  // Only the ones that failed for a reason worth retrying stay in the browser.
  const keep = cleanContacts(guest).filter((c) => retry.includes(c.homeId));
  writeJson(CONTACTS_KEY, keep.length ? keep : null);
  return mergeContacts(
    remote,
    up.filter((c) => merged.includes(c.homeId)),
  );
}

const contactsStore = remoteStore(loadContacts);

export function useContacted(): Contacted[] {
  const auth = useAuth();
  const guest = useJson<Contacted[]>(CONTACTS_KEY, noContacts);
  const userId = auth.status === "signedIn" ? (auth.user?.id ?? null) : null;
  const mine = useRemote(contactsStore, userId);
  if (auth.status === "loading") return noContacts;
  return userId ? mine : guest;
}

/** Fire and forget: the visit to WhatsApp never waits on this. */
export function recordContact(homeId: string, roomId?: string) {
  void (async () => {
    const auth = getAuthState().status === "loading" ? await whenAuthReady() : getAuthState();
    const at = Date.now();
    if (auth.status !== "signedIn" || !auth.user) {
      const rest = cleanContacts(readJson<unknown[]>(CONTACTS_KEY, []));
      writeJson(CONTACTS_KEY, applyContact(rest, homeId, roomId, at));
      return;
    }
    const userId = auth.user.id;
    const live = () => contactsStore.get().userId === userId;
    const before = contactsStore.get().items;
    const error = await optimistic(
      () => live() && contactsStore.set(applyContact(before, homeId, roomId, at)),
      async () => (await upsertContact(userId, { homeId, roomId, at })).error,
      () => live() && contactsStore.set(before),
    );
    if (error) console.warn("Could not save this contact", error);
  })();
}

/* ── Reports about a home ──
 * A server function (guests can report too). Resolves to { error } instead of throwing. */
export type Report = { homeId: string; reason: string; details: string; at: number };
export type ActivityResult = { error: string | null };

const NETWORK_ERROR = "Something went wrong. Please try again.";
const failure = (e: unknown, signedOut = "Please log in and try again."): string => {
  const code =
    e && typeof e === "object" && "statusCode" in e ? (e as { statusCode: number }) : null;
  if (code?.statusCode === 401) return signedOut;
  if (code?.statusCode === 403) return "You don't have access to do that.";
  return NETWORK_ERROR;
};

export async function addReport(report: Omit<Report, "at">): Promise<ActivityResult> {
  const input = reportSchema.safeParse({
    listingId: report.homeId,
    reason: report.reason,
    details: report.details,
  });
  if (!input.success)
    return { error: "Choose a reason and keep your note under 2,000 characters." };
  try {
    const res = await createReportFn({ data: input.data });
    return { error: res.ok ? null : res.error };
  } catch (e) {
    return { error: failure(e) };
  }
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

async function loadClaims(userId: string): Promise<Claim[]> {
  const { data, error } = await supabase
    .from("claims")
    .select("*")
    .eq("user_id", userId) // admins can read every claim under RLS: always filter to my own
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(toClaim);
}
const claimsStore = remoteStore(loadClaims);

/** My own claims (newest first); empty when signed out. */
export function useClaims(): Claim[] {
  const auth = useAuth();
  const userId = auth.status === "signedIn" ? (auth.user?.id ?? null) : null;
  return useRemote(claimsStore, userId);
}

export type AddClaimResult = { claim: Claim; error: null } | { claim: null; error: string };

/** Needs a signed-in user; the reference (TP-XXXXX) is generated on the server. */
export async function addClaim(
  claim: Omit<Claim, "reference" | "createdAt" | "status">,
): Promise<AddClaimResult> {
  const input = claimSchema.safeParse({
    listingId: claim.homeId,
    homeName: claim.homeName,
    problem: claim.problem,
    outcome: claim.outcome,
    details: claim.details,
    phone: claim.phone,
  });
  if (!input.success)
    return {
      claim: null,
      error: input.error.issues[0]?.message ?? "Check the form and try again.",
    };
  try {
    const res = await createClaimFn({ data: input.data });
    if (!res.ok) return { claim: null, error: res.error };
    const { items, userId } = claimsStore.get();
    if (userId)
      claimsStore.set([res.claim, ...items.filter((c) => c.reference !== res.claim.reference)]);
    return { claim: res.claim, error: null };
  } catch (e) {
    return { claim: null, error: failure(e, "Please log in to send a request.") };
  }
}

/** DEV button: the team moves a request along from the admin side. Admin only on the server. */
export async function setClaimStatus(
  reference: string,
  status: ClaimStatus,
): Promise<ActivityResult> {
  try {
    const res = await setClaimStatusFn({ data: { reference, status } });
    if (!res.ok) return { error: res.error };
    const { items, userId } = claimsStore.get();
    if (userId)
      claimsStore.set(items.map((c) => (c.reference === reference ? { ...c, status } : c)));
    return { error: null };
  } catch (e) {
    return { error: failure(e) };
  }
}

export const problemLabel: Record<ClaimProblem, string> = {
  fake: "It was fake or a scam",
  taken: "It was already taken",
  "not-as-advertised": "It wasn't as advertised",
};

/* ── "Tell me when there are homes near…" ──
 * The request goes to the server (validated, unique per university + contact). Only the
 * guest's own contact is remembered here, per university, so the page can say "we'll message
 * you"; other people's contacts are never readable from the browser. */
const NOTIFY_KEY = "instayhomes-notify-demo";
const noNotify: Record<string, string> = {};

export const useNotifyRequests = () => useJson<Record<string, string>>(NOTIFY_KEY, noNotify);

export async function addNotifyRequest(
  universityId: string,
  contact: string,
): Promise<ActivityResult> {
  const clean = normalizeContact(contact);
  if (!clean) return { error: "Enter a WhatsApp number or an email address." };
  try {
    const res = await createNotifyRequestFn({ data: { universityId, contact: clean } });
    if (!res.ok) return { error: res.error };
    writeJson(NOTIFY_KEY, {
      ...readJson<Record<string, string>>(NOTIFY_KEY, {}),
      [universityId]: contact.trim(),
    });
    return { error: null };
  } catch (e) {
    return { error: failure(e) };
  }
}
