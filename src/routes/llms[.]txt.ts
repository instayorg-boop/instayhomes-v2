import { createFileRoute } from "@tanstack/react-router";
import { supabase, dbConfigured } from "@/lib/db/client";
import { fetchUniversityDb } from "@/lib/db/universities";
import { fetchPlanPrices } from "@/lib/db/plan-prices";
import { fetchPublishedPosts } from "@/lib/db/blog";
import { toPublicUniversities } from "@/lib/universities";
import { buildLlmsTxt } from "@/lib/llms";

const warn = (what: string) => (error: unknown) => {
  console.warn(`llms.txt: could not load ${what}.`, error);
  return null;
};

// A plain-text summary for AI assistants and answer engines (llmstxt.org), built from the database
// like the sitemap: each university page, the cities covered, live homes, the plan and the promise.
// Anything the database can't answer is left out rather than guessed.
export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: async () => {
        const [db, count, prices, posts] = dbConfigured
          ? await Promise.all([
              fetchUniversityDb().catch(warn("universities")),
              supabase
                .from("listings")
                .select("id", { count: "exact", head: true })
                .eq("status", "live")
                .then((r) => (r.error ? null : r.count)),
              fetchPlanPrices().catch(warn("plan prices")),
              fetchPublishedPosts(),
            ])
          : [null, null, null, null];
        const body = buildLlmsTxt({
          universities: db ? toPublicUniversities(db) : [],
          liveHomes: count ?? null,
          prices: prices ?? {},
          guides: posts ?? [],
        });
        return new Response(body, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
