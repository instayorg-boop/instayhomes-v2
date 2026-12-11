// Traffic campaigns (tracking links) in the database. Admin reads/writes are createServerFn
// handlers on the service-role client. Each link's visit count is stored here
// (src/lib/db/campaign-visits.ts); sign-ups come from the profile a link's visitor creates, and
// revenue and spend from the finance data.
// The UI-facing wrapper is src/lib/admin-traffic.ts.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminClient } from "@/lib/db/service.server";
import { adminActor } from "@/lib/db/admin-actor.server";
import { isSource, validateCampaign, type Campaign } from "@/lib/admin-traffic";

// TODO: drop this local row type and the casts once src/lib/db/types.ts is regenerated with campaigns.
export type CampaignRow = {
  id: string;
  source: string;
  name: string;
  slug: string;
  created_by: string;
  created_at: string;
  visits?: number;
};

export const campaignFromRow = (r: CampaignRow): Campaign => ({
  id: r.id,
  source: r.source as Campaign["source"],
  name: r.name,
  slug: r.slug,
  createdAt: r.created_at,
  createdBy: r.created_by,
  visits: r.visits ?? 0,
});

/** Reading definitions: also the screens that show a user's source or revenue per source. */
const TRAFFIC_READ = ["traffic", "users.view", "finance.revenue", "finance.expenses"] as const;
const db = async (read = false) =>
  (await adminClient(read ? TRAFFIC_READ : "traffic")) as unknown as SupabaseClient;
const ID = /^[A-Za-z0-9_-]{1,64}$/;

async function loadAll(client: SupabaseClient): Promise<Campaign[]> {
  const r = await client.from("campaigns").select("*").order("created_at").order("id");
  if (r.error) throw new Error(r.error.message);
  return (r.data as CampaignRow[]).map(campaignFromRow);
}

export const fetchCampaigns = createServerFn({ method: "GET" }).handler(
  async (): Promise<Campaign[]> => loadAll(await db(true)),
);

export const createCampaignSchema = z.object({
  campaign: z.object({
    id: z.string().trim().min(1).max(64),
    source: z.string().max(40),
    name: z.string().trim().min(1).max(120),
    slug: z.string().trim().min(1).max(64),
    createdAt: z.string().max(40).optional(),
    /** Ignored: created_by is always the verified admin. Optional for older callers. */
    createdBy: z.string().max(120).optional(),
  }),
});

/** Adds a campaign. The link code (slug) and the name within a source must be unused. */
export const createCampaignFn = createServerFn({ method: "POST" })
  .inputValidator(createCampaignSchema)
  .handler(async ({ data }): Promise<Campaign[]> => {
    const c = data.campaign as Campaign;
    if (!ID.test(c.id)) throw new Error("Invalid campaign id.");
    if (!isSource(c.source)) throw new Error("Unknown source.");
    const actor = await adminActor("traffic");
    const client = actor.db as unknown as SupabaseClient;
    const problem = validateCampaign(await loadAll(client), c);
    if (problem) throw new Error(problem);
    const r = await client.from("campaigns").insert({
      id: c.id,
      source: c.source,
      name: c.name.trim(),
      slug: c.slug,
      created_by: actor.name.slice(0, 120), // the verified admin; the client's createdBy is ignored
    });
    if (r.error)
      throw new Error(
        r.error.code === "23505"
          ? "That link code is already used by another campaign."
          : r.error.message,
      );
    return loadAll(client);
  });

export const deleteCampaignFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data }): Promise<Campaign[]> => {
    const client = await db();
    const r = await client.from("campaigns").delete().eq("id", data.id);
    if (r.error) throw new Error(r.error.message);
    return loadAll(client);
  });
