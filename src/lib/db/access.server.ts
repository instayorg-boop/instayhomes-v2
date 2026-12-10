// SERVER ONLY. Does the caller have a running Instay Plus? Decided from the database
// (subscriptions are written only after Lenco confirms payment), never from the browser.
import { serviceClient } from "@/lib/db/service.server";

/** True when the request's signed-in user has a subscription that has not ended. Never throws. */
export async function hasActivePlus(request: Request): Promise<boolean> {
  try {
    const { requireUser } = await import("@/lib/db/auth.server");
    const user = await requireUser(request);
    const { data } = await serviceClient()
      .from("subscriptions")
      .select("id")
      .eq("user_id", user.id)
      .is("ended_at", null)
      .gt("ends_at", new Date().toISOString())
      .limit(1);
    return Boolean(data?.length);
  } catch {
    return false;
  }
}
