// Search and AI-answer-engine helpers: canonical links, JSON-LD structured data, and the one
// description the site leads with. Pure and browser-safe.
export const SITE_URL = "https://instayhomes.com";
export const SITE_NAME = "Instay Homes";

/** The hero line. Keep the words people search for: hostels, boarding houses, student apartments. */
export const HERO_DESCRIPTION =
  "Hostels, boarding houses and student apartments near universities in Zambia, from landlords we've checked. Browse free, then chat with them on WhatsApp.";

export const abs = (path: string) => (path === "/" ? SITE_URL : `${SITE_URL}${path}`);
export const canonical = (path: string) => ({ rel: "canonical", href: abs(path) });

/** A <script type="application/ld+json"> head entry. `<` is escaped so content can't close the tag. */
export const jsonLd = (data: Record<string, unknown>) => ({
  type: "application/ld+json",
  children: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c"),
});

export const organizationLd = () =>
  jsonLd({
    "@type": "Organization",
    "@id": `${SITE_URL}/#org`,
    name: SITE_NAME,
    url: SITE_URL,
    description: HERO_DESCRIPTION,
    areaServed: { "@type": "Country", name: "Zambia" },
    address: { "@type": "PostalAddress", addressLocality: "Lusaka", addressCountry: "ZM" },
  });

export const websiteLd = () =>
  jsonLd({
    "@type": "WebSite",
    "@id": `${SITE_URL}/#site`,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "en-ZM",
    publisher: { "@id": `${SITE_URL}/#org` },
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  });

export const faqLd = (items: readonly (readonly [string, string])[]) =>
  jsonLd({
    "@type": "FAQPage",
    mainEntity: items.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  });

export const breadcrumbLd = (trail: readonly (readonly [string, string])[]) =>
  jsonLd({
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: abs(path),
    })),
  });

export const articleLd = (g: {
  slug: string;
  title: string;
  dek: string;
  image: string;
  published: string;
}) =>
  jsonLd({
    "@type": "Article",
    headline: g.title,
    description: g.dek,
    image: g.image.startsWith("https://") ? [g.image] : undefined,
    datePublished: g.published,
    mainEntityOfPage: abs(`/blog/${g.slug}`),
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: { "@id": `${SITE_URL}/#org` },
  });

export const homeLd = (h: {
  id: string;
  title: string;
  type: string;
  area: string;
  city: string;
  about: string;
  photos: { src: string }[];
  fromPrice: number;
  lat?: number | null;
  lng?: number | null;
}) =>
  jsonLd({
    "@type": "LodgingBusiness",
    name: h.title,
    description: h.about || `${h.type} in ${h.area}, ${h.city}, Zambia.`,
    url: abs(`/listing?home=${encodeURIComponent(h.id)}`),
    image: h.photos.slice(0, 5).map((p) => p.src),
    address: {
      "@type": "PostalAddress",
      addressLocality: h.city,
      addressRegion: h.area,
      addressCountry: "ZM",
    },
    priceRange: `From K${h.fromPrice} a month`,
    makesOffer: {
      "@type": "Offer",
      priceCurrency: "ZMW",
      price: h.fromPrice,
      priceSpecification: { "@type": "UnitPriceSpecification", unitText: "MON" },
    },
  });
