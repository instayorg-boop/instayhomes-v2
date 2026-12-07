// Pure helpers for saved homes (no I/O), unit-tested in src/test/saved-core.test.ts.

/** Adds or removes one id. Newest saves go first; never duplicates. */
export function applySaved(ids: readonly string[], id: string, saved: boolean): string[] {
  const rest = ids.filter((x) => x !== id);
  return saved ? [id, ...rest] : rest;
}

/** Merges guest ids into a signed-in user's list: de-duplicated, blanks dropped, user's order first. */
export function mergeSavedIds(remote: readonly string[], local: readonly unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of [...remote, ...local]) {
    if (typeof id !== "string" || !id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

export type MergeOutcome = { id: string; error: { code?: string } | null };

/**
 * Splits per-id upsert results. `merged` saved fine; `invalid` hit a foreign key failure
 * (the listing no longer exists) so they are dropped; `retry` failed for another reason and
 * stay in the local copy.
 */
export function partitionMerge(results: readonly MergeOutcome[]) {
  const merged: string[] = [];
  const invalid: string[] = [];
  const retry: string[] = [];
  for (const r of results) {
    if (!r.error) merged.push(r.id);
    else if (r.error.code === "23503") invalid.push(r.id);
    else retry.push(r.id);
  }
  return { merged, invalid, retry };
}

/**
 * Optimistic update: apply now, run the request, undo with `rollback` if it fails.
 * Resolves to the error message, or null on success.
 */
export async function optimistic(
  apply: () => void,
  request: () => Promise<{ message: string } | null>,
  rollback: () => void,
): Promise<string | null> {
  apply();
  try {
    const error = await request();
    if (!error) return null;
    rollback();
    return error.message;
  } catch (e) {
    rollback();
    return e instanceof Error ? e.message : "Something went wrong.";
  }
}

/* ── Contacted landlords (pure) ── */
export type ContactItem = { homeId: string; roomId?: string | undefined; at: number };

/** Keeps only well-formed guest entries (string homeId, finite timestamp). */
export function cleanContacts(list: readonly unknown[]): ContactItem[] {
  const out: ContactItem[] = [];
  for (const c of list) {
    if (!c || typeof c !== "object") continue;
    const { homeId, roomId, at } = c as Record<string, unknown>;
    if (typeof homeId !== "string" || !homeId || typeof at !== "number" || !Number.isFinite(at))
      continue;
    out.push({ homeId, roomId: typeof roomId === "string" && roomId ? roomId : undefined, at });
  }
  return out;
}

/** Newest contact per home, newest first. */
export function mergeContacts(
  remote: readonly ContactItem[],
  local: readonly unknown[],
): ContactItem[] {
  const best = new Map<string, ContactItem>();
  for (const c of [...remote, ...cleanContacts(local)]) {
    const cur = best.get(c.homeId);
    if (!cur || c.at > cur.at) best.set(c.homeId, c);
  }
  return [...best.values()].sort((a, b) => b.at - a.at);
}

/** Guest contacts worth uploading: new homes, or newer than what the account already has. */
export function contactsToUpload(
  remote: readonly ContactItem[],
  local: readonly unknown[],
): ContactItem[] {
  const have = new Map(remote.map((c) => [c.homeId, c.at]));
  const newest = mergeContacts([], local);
  return newest.filter((c) => !have.has(c.homeId) || c.at > (have.get(c.homeId) ?? 0));
}

/** Records a contact: replaces any earlier one for the same home and puts it first. */
export function applyContact(
  list: readonly ContactItem[],
  homeId: string,
  roomId: string | undefined,
  at: number,
): ContactItem[] {
  return [{ homeId, roomId, at }, ...list.filter((c) => c.homeId !== homeId)];
}

/** Row from contact_events -> the shape the UI uses. */
export function toContactItem(row: {
  listing_id: string;
  room_id: string | null;
  created_at: string;
}): ContactItem {
  return {
    homeId: row.listing_id,
    roomId: row.room_id ?? undefined,
    at: Date.parse(row.created_at) || 0,
  };
}
