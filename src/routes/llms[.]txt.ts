import { createFileRoute } from "@tanstack/react-router";
import { HERO_DESCRIPTION, SITE_NAME, abs } from "@/lib/seo";

// A plain-text summary for AI assistants and answer engines (llmstxt.org).
export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(
          `# ${SITE_NAME}

> ${HERO_DESCRIPTION}

${SITE_NAME} lists hostels, boarding houses and student apartments near universities in Zambia. Landlords are checked before listing. Students browse for free; Instay Plus (K199 for 30 days) unlocks chatting with landlords on WhatsApp. Homes are covered by a Money-back Promise.

## Key pages
- [Search student accommodation](${abs("/search")}): filter homes by university, price and type
- [Student renting guides](${abs("/blog")}): practical advice on renting near campus in Zambia
- [Pricing and plans](${abs("/plans")}): what Instay Plus costs and includes
- [How it works and FAQs](${abs("/help")})
- [About ${SITE_NAME}](${abs("/about")})

## Machine-readable
- [Sitemap](${abs("/sitemap.xml")})
`,
          {
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "public, max-age=3600",
            },
          },
        ),
    },
  },
});
