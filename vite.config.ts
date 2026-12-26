// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Vercel's image resizer (/_vercel/image) for link previews: chat apps like WhatsApp drop og:image
// files that are too heavy, so shareImage() in src/lib/seo.ts points at 1200 px copies. Only our
// own hosts may be resized. Keep sizes in step with SHARE_IMAGE_WIDTHS. The wrapper's type lists
// only a few nitro options, but it passes all of them to nitro, whose Vercel preset merges
// `vercel.config` into the build's config.json.
//
// The server runs in Frankfurt, next to the Supabase database (eu-central-1): each page makes
// several database reads in a row, so from Vercel's default (Washington) every page waited on
// repeated trips across the Atlantic. Keep the two together if the database ever moves.
const vercelOptions = {
  vercel: {
    functions: { regions: ["fra1"] },
    config: {
      images: {
        sizes: [640, 1200],
        domains: [],
        remotePatterns: [{ protocol: "https", hostname: "**.instayhomes.com" }],
        minimumCacheTTL: 2_678_400,
        formats: ["image/webp"],
      },
    },
  },
} as { preset?: string };

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  nitro: vercelOptions,
});
