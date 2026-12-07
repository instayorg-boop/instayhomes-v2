// Shared by the admin client caches (landlords, reports): saves run one after another, so
// "save, then change again" always reaches the database in that order. On failure the cache is
// reloaded from the database, so the screen shows what is really stored.
import { toast } from "sonner";
import { dbConfigured } from "@/lib/db/client";

export function makePersist(what: string, reload: () => Promise<void>) {
  let queue: Promise<unknown> = Promise.resolve();
  return function persist<T>(job: () => Promise<T>, onDone?: (r: T) => void) {
    if (!dbConfigured) return;
    queue = queue.then(job).then(
      (r) => onDone?.(r),
      (e) => {
        console.error(`Saving ${what} failed`, e);
        toast.error("Could not save to the database. Showing what is stored.");
        return reload();
      },
    );
  };
}
