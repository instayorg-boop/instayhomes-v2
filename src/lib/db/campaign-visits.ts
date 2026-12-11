// Counts one visit for a tracking link (src/lib/arrival.ts). Public: anyone opening a link calls
// it. Unknown codes change nothing; the browser only calls it once per link.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const recordCampaignVisitFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ slug: z.string().regex(/^[a-z0-9-]{2,40}$/) }))
  .handler(async ({ data }): Promise<void> => {
    const { serviceClient } = await import("@/lib/db/service.server");
    // TODO: drop the cast once src/lib/db/types.ts is regenerated with record_campaign_visit.
    const sb = serviceClient() as unknown as {
      rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ error: Error | null }>;
    };
    const { error } = await sb.rpc("record_campaign_visit", { p_slug: data.slug });
    if (error) throw new Error(error.message);
  });
