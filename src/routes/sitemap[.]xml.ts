import { createFileRoute } from "@tanstack/react-router";
import { supabase, dbConfigured } from "@/lib/db/client";
import { abs } from "@/lib/seo";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const STATIC = [
  "/",
  "/search",
  "/blog",
  "/plans",
  "/pricing",
  "/about",
  "/help",
  "/contact",
  "/landlords",
];

// Every public page: the site's own pages, each university's search, each live home, each guide.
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
            supabase.from("universities").select("id"),
            supabase.from("listings").select("id, updated_at").eq("status", "live"),
            supabase.from("blog_posts").select("slug, updated_at").eq("status", "published"),
          ]);
          for (const r of u.data ?? [])
            urls.push({
              loc: abs(`/search?university=${encodeURIComponent(r.id)}`),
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
