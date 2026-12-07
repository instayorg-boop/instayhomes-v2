// Traffic campaigns (tracking links) in the database. Admin reads/writes are createServerFn
// handlers on the service-role client. Only the definitions are stored; sign-ups, revenue and
// spend per campaign are still worked out from the demo users and finance data.
// The UI-facing wrapper is src/lib/admin-traffic.ts.
import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminClient } from "@/lib/db/service.server";
import { isSource, validateCampaign, type Campaign } from "@/lib/admin-traffic";

// TODO: drop this local row type and the casts once src/lib/db/types.ts is regenerated with campaigns.
export type CampaignRow = {
  id: string;
  source: string;
  name: string;
  slug: string;
  created_by: string;
  created_at: string;
};

export const campaignFromRow = (r: CampaignRow): Campaign => ({
  id: r.id,
  source: r.source as Campaign["source"],
  name: r.name,
  slug: r.slug,
  createdAt: r.created_at,
  createdBy: r.created_by,
});

const db = async () => (await adminClient()) as unknown as SupabaseClient;
const ID = /^[A-Za-z0-9_-]{1,64}$/;

async function loadAll(client: SupabaseClient): Promise<Campaign[]> {
  const r = await client.from("campaigns").select("*").order("created_at").order("id");
  if (r.error) throw new Error(r.error.message);
  return (r.data as CampaignRow[]).map(campaignFromRow);
}

export const fetchCampaigns = createServerFn({ method: "GET" }).handler(
  async (): Promise<Campaign[]> => loadAll(await db()),
);

/** Adds a campaign. The link code (slug) and the name within a source must be unused. */
export const createCampaignFn = createServerFn({ method: "POST" })
  .inputValidator((d: { campaign: Campaign }) => d)
  .handler(async ({ data }): Promise<Campaign[]> => {
    const c = data.campaign;
    if (!ID.test(c.id)) throw new Error("Invalid campaign id.");
    if (!isSource(c.source)) throw new Error("Unknown source.");
    const client = await db();
    const problem = validateCampaign(await loadAll(client), c);
    if (problem) throw new Error(problem);
    const r = await client.from("campaigns").insert({
      id: c.id,
      source: c.source,
      name: c.name.trim(),
      slug: c.slug,
      created_by: String(c.createdBy ?? "").slice(0, 120),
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
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }): Promise<Campaign[]> => {
    const client = await db();
    const r = await client.from("campaigns").delete().eq("id", data.id);
    if (r.error) throw new Error(r.error.message);
    return loadAll(client);
  });
