// The llms.txt summary for AI assistants and answer engines (llmstxt.org). Pure, so it can be tested;
// src/routes/llms[.]txt.ts reads the database and passes the facts in.
import { HERO_DESCRIPTION, SITE_NAME, abs } from "@/lib/seo";
import { universityPagePath } from "@/lib/university-pages";
import type { University } from "@/lib/universities";

export type LlmsFacts = {
  /** The public universities, with their live home counts. Empty when the database can't be read. */
  universities: readonly University[];
  /** Live homes on the site, or null when unknown. */
  liveHomes: number | null;
  /** Plan prices in kwacha, keyed by plan id. Missing plans use the built-in prices. */
  prices: Record<string, number>;
  /** Newest published guides first. */
  guides: readonly { slug: string; title: string }[];
};

const homes = (n: number) => `${n.toLocaleString("en")} ${n === 1 ? "home" : "homes"}`;

export function buildLlmsTxt({ universities, liveHomes, prices, guides }: LlmsFacts): string {
  const selfService = prices["self-service"] ?? 199;
  const assisted = prices["assisted"] ?? 399;
  const cities = [...new Set(universities.map((u) => u.city).filter(Boolean))].sort();
  const lines: string[] = [
    `# ${SITE_NAME}`,
    "",
    `> ${HERO_DESCRIPTION}`,
    "",
    `${SITE_NAME} lists hostels, boarding houses and student apartments near universities in Zambia.` +
      (cities.length ? ` It covers ${cities.join(", ")}.` : "") +
      (liveHomes !== null ? ` There are ${homes(liveHomes)} listed right now.` : ""),
    "",
    "## How it works",
    `- Browsing is free. Instay Plus (K${selfService} for 30 days, one payment that doesn't renew) unlocks chatting with every landlord on WhatsApp. Assisted (K${assisted}) adds a helper who shortlists rooms and arranges viewings.`,
    "- Before a home goes live, we check the landlord's NRC and proof they own or manage it, and review the photos. Landlords who pass get a blue tick.",
    "- Money-back Promise: if a home a student contacted is fake, already taken or materially different from its listing, they tell us within their 30 days. Routine price updates or changes made afterwards do not automatically qualify. If we confirm a covered issue, they can choose a Plus refund or 30 free days.",
    "- Landlords set rent and deposits, which can change over time. Students should confirm the current amount before paying; rent and deposits are paid to the landlord, never through the site.",
    "",
  ];
  if (universities.length > 0) {
    lines.push("## Student accommodation by university");
    for (const u of universities) {
      const count = u.listings === undefined ? "" : `, ${homes(u.listings)}`;
      lines.push(
        `- [Student accommodation near ${u.name} (${u.short})](${abs(universityPagePath(u.id))}): ${u.city || "Zambia"}${count}`,
      );
    }
    lines.push("");
  }
  lines.push(
    "## Key pages",
    `- [Search student accommodation](${abs("/search")}): filter homes by university, price and type`,
    `- [Pricing](${abs("/pricing")}): what Instay Plus costs and includes`,
    `- [Why you pay before you visit](${abs("/why-we-charge")}): what the access payment pays for and how students are protected`,
    `- [Universities we cover](${abs("/universities")}): every university with student accommodation on ${SITE_NAME}`,
    `- [How it works and FAQs](${abs("/help")})`,
    `- [Student renting guides](${abs("/blog")}): practical advice on renting near campus in Zambia`,
    `- [For landlords](${abs("/landlords")}): list a property`,
    `- [About ${SITE_NAME}](${abs("/about")})`,
    "",
  );
  if (guides.length > 0) {
    lines.push("## Guides");
    for (const g of guides.slice(0, 10)) lines.push(`- [${g.title}](${abs(`/blog/${g.slug}`)})`);
    lines.push("");
  }
  lines.push("## Machine-readable", `- [Sitemap](${abs("/sitemap.xml")})`, "");
  return lines.join("\n");
}
