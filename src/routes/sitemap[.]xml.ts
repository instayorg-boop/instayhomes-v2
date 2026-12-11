import { createFileRoute } from "@tanstack/react-router";
import { supabase, dbConfigured } from "@/lib/db/client";
import { abs } from "@/lib/seo";
import { fetchUniversityDb } from "@/lib/db/universities";
import { toPublicUniversities } from "@/lib/universities";
import { universityPagePath } from "@/lib/university-pages";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
// /plans is left out: it is noindex (a checkout step, not a page to land on); /pricing covers it.
const STATIC = [
  "/",
  "/search",
  "/blog",
  "/pricing",
  "/about",
  "/help",
  "/contact",
  "/landlords",
  "/money-back",
  "/why-we-charge",
  "/universities",
];

// Every public page: the site's own pages, each public university's page, each live home, each guide.
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const urls: { loc: string; lastmod?: string; priority: string }[] = STATIC.map((p) => ({
          loc: abs(p),
          priority: p === "/" ? "1.0" : "0.7",
        }));
        if (dbConfigured) {
          const [u, l, b] = await Promise.all([
            // Only universities the site shows; an inactive one's page is noindex.
            fetchUniversityDb()
              .then(toPublicUniversities)
              .catch((error: unknown) => {
                console.warn("Sitemap: could not load universities.", error);
                return [];
              }),
            supabase.from("listings").select("id, updated_at").eq("status", "live"),
            supabase.from("blog_posts").select("slug, updated_at").eq("status", "published"),
          ]);
          for (const uni of u)
            urls.push({
              loc: abs(universityPagePath(uni.id)),
              priority: "0.9",
            });
          for (const r of l.data ?? [])
            urls.push({
              loc: abs(`/listing?home=${encodeURIComponent(r.id)}`),
              lastmod: r.updated_at.slice(0, 10),
              priority: "0.8",
            });
          for (const r of b.data ?? [])
            urls.push({
              loc: abs(`/blog/${r.slug}`),
              lastmod: r.updated_at.slice(0, 10),
              priority: "0.6",
            });
        }
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
          .map(
            (x) =>
              `<url><loc>${esc(x.loc)}</loc>${x.lastmod ? `<lastmod>${x.lastmod}</lastmod>` : ""}<priority>${x.priority}</priority></url>`,
          )
          .join("\n")}\n</urlset>`;
        return new Response(xml, {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
