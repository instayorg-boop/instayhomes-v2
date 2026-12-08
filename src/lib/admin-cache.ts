// A small client cache with the same shape as the one in admin-listings.ts: pages read it with a
// synchronous hook, every action updates it at once, then saves through a server function (saves
// run one after another). It loads from the database on first use. Without Supabase env vars
// (tests, plain previews) it starts from `seed` (empty, for the admin pages) and stays in memory.
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { dbConfigured } from "@/lib/db/client";

export function createCache<T>(opts: {
  /** What the pages show without a database (nothing, in the app). */
  seed: T;
  /** Before the first load finishes (database configured). */
  empty: T;
  load: () => Promise<T>;
  /** For messages: "blog posts". */
  what: string;
}) {
  let state: T = dbConfigured ? opts.empty : opts.seed;
  let loadStarted = false;
  const subs = new Set<() => void>();
  const subscribe = (f: () => void) => {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  };
  const publish = (next: T) => {
    state = next;
    subs.forEach((f) => f());
  };

  async function reload() {
    try {
      publish(await opts.load());
    } catch (e) {
      console.error(`Could not load ${opts.what}`, e);
      toast.error(`Could not load ${opts.what}`);
    }
  }

  // Saves run one after another, so "create, then edit" reaches the database in that order.
  let queue: Promise<unknown> = Promise.resolve();
  function persist<R>(job: () => Promise<R>, onDone?: (r: R) => void) {
    if (!dbConfigured) return;
    queue = queue.then(job).then(
      (r) => onDone?.(r),
      (e) => {
        console.error(`Saving ${opts.what} failed`, e);
        toast.error(
          e instanceof Error && e.message
            ? `Could not save: ${e.message}`
            : "Could not save to the database. Showing what is stored.",
        );
        return reload();
      },
    );
  }

  function use<S>(select: (s: T) => S): S {
    useEffect(() => {
      if (dbConfigured && !loadStarted) {
        loadStarted = true;
        void reload();
      }
    }, []);
    return useSyncExternalStore(
      subscribe,
      () => select(state),
      () => select(state),
    );
  }

  return {
    use,
    read: () => state,
    publish,
    persist,
    /** Back to the stored data (the database, or the seed without one). */
    reset: () => {
      if (dbConfigured) void reload();
      else publish(opts.seed);
    },
  };
}
