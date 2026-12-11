// Search and AI-answer-engine helpers: canonical links, JSON-LD structured data, and the one
// description the site leads with. Pure and browser-safe.
import { company } from "@/lib/company";

export const SITE_URL = "https://instayhomes.com";
export const SITE_NAME = "Instay Homes";
export const SITE_LOGO_URL = `${SITE_URL}/coral-heart-door-icon.png`;

/** The hero line. Keep the words people search for: hostels, boarding houses, student apartments. */
export const HERO_DESCRIPTION =
  "Hostels, boarding houses and student apartments near universities in Zambia, from landlords we've checked. Browse free, then chat with them on WhatsApp.";

/**
 * The brand's social profiles (full https:// links). Empty ones are left out of the footer and the
 * structured data. Fill these in once the accounts' addresses are confirmed.
 */
export const SOCIAL = {
  facebook: "https://web.facebook.com/profile.php?id=61565212592312",
  instagram: "https://www.instagram.com/instayhomes/",
  tiktok: "https://www.tiktok.com/@instayhomes",
};
export const socialLinks = (social: Record<string, string> = SOCIAL) =>
  Object.entries(social).filter(([, url]) => url.startsWith("https://")) as [string, string][];

/** Hosts whose images the share-image resizer may fetch (listing photos live on R2 under these). */
const SHARE_IMAGE_HOST = /^(?:[a-z0-9-]+\.)*instayhomes\.com$/i;
/** Widths the resizer allows. Keep in step with `images.sizes` in vite.config.ts. */
export const SHARE_IMAGE_WIDTHS = [640, 1200] as const;

/**
 * An absolute preview image for og:image / twitter:image that chat apps will actually show.
 * WhatsApp drops preview images that are too heavy (roughly over 300 KB), and listing photos are
 * stored up to 1600 px, so our own images go through Vercel's resizer at 1200 px wide. Images on
 * other hosts (Unsplash, already sized) are returned as they are.
 */
export const shareImage = (src: string, width: (typeof SHARE_IMAGE_WIDTHS)[number] = 1200) => {
  if (!src) return "";
  let url: URL;
  try {
    url = new URL(src, SITE_URL);
  } catch {
    return "";
  }
  if (url.protocol !== "https:") return "";
  if (!SHARE_IMAGE_HOST.test(url.hostname)) return url.href;
  const source = url.origin === SITE_URL ? url.pathname : url.href;
  return `${SITE_URL}/_vercel/image?url=${encodeURIComponent(source)}&w=${width}&q=75`;
};

export const abs = (path: string) => (path === "/" ? SITE_URL : `${SITE_URL}${path}`);
export const canonical = (path: string) => ({ rel: "canonical", href: abs(path) });

/** A <script type="application/ld+json"> head entry. `<` is escaped so content can't close the tag. */
export const jsonLd = (data: Record<string, unknown>) => ({
  type: "application/ld+json",
  children: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c"),
});

/** The company's WhatsApp number as digits only, the way wa.me links take it. */
const whatsappDigits = (phone: string) => phone.replace(/\D/g, "");

export const organizationLd = () =>
  jsonLd({
    "@type": "Organization",
    "@id": `${SITE_URL}/#org`,
    name: SITE_NAME,
    legalName: company.legalName,
    url: SITE_URL,
    logo: SITE_LOGO_URL,
    description: HERO_DESCRIPTION,
    foundingDate: company.foundingDate,
    identifier: {
      "@type": "PropertyValue",
      propertyID: "PACRA company registration number",
      value: company.registrationNumber,
    },
    email: company.email,
    telephone: company.phone,
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        telephone: company.phone,
        email: company.email,
        url: `https://wa.me/${whatsappDigits(company.phone)}`,
        availableLanguage: ["en"],
        areaServed: "ZM",
        // Mirrors company.openingHours.
        hoursAvailable: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
          opens: "08:00",
          closes: "20:00",
        },
      },
    ],
    sameAs: socialLinks().map(([, url]) => url),
    areaServed: { "@type": "Country", name: "Zambia" },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Lusaka",
      addressRegion: "Lusaka Province",
      addressCountry: "ZM",
    },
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
  updated?: string;
  author?: { name: string; role: string; path: string };
}) =>
  jsonLd({
    "@type": "Article",
    headline: g.title,
    description: g.dek,
    image: g.image.startsWith("https://") ? [g.image] : undefined,
    datePublished: g.published,
    dateModified: g.updated ?? g.published,
    mainEntityOfPage: abs(`/blog/${g.slug}`),
    author: g.author
      ? { "@type": "Person", name: g.author.name, jobTitle: g.author.role, url: abs(g.author.path) }
      : { "@type": "Organization", name: SITE_NAME },
    publisher: { "@id": `${SITE_URL}/#org` },
  });

/** 2 decimal places is about 1 km: enough to place a home in its neighbourhood, not its door. */
export const roundCoord = (n: number) => Math.round(n * 100) / 100;

/** The province of each town with a university we list. Unknown towns leave the region out. */
const PROVINCES: Record<string, string> = {
  lusaka: "Lusaka Province",
  chongwe: "Lusaka Province",
  kafue: "Lusaka Province",
  kitwe: "Copperbelt Province",
  ndola: "Copperbelt Province",
  kabwe: "Central Province",
  livingstone: "Southern Province",
  choma: "Southern Province",
  chipata: "Eastern Province",
  kasama: "Northern Province",
  mansa: "Luapula Province",
  solwezi: "North-Western Province",
  mongu: "Western Province",
  chinsali: "Muchinga Province",
};
export const provinceOf = (city: string) => PROVINCES[city.trim().toLowerCase()];

export const homeLd = (h: {
  id: string;
  title: string;
  type: string;
  area: string;
  city: string;
  about: string;
  photos: { src: string }[];
  fromPrice: number;
  /** Already rounded upstream; rounded again here so an exact position can never be printed. */
  approxGeo?: { lat: number; lng: number } | undefined;
  /** The nearest university by name, and how far its nearest campus is ("1.2 km"). */
  nearestUniversity?: { name: string; distance: string } | null | undefined;
}) => {
  const region = provinceOf(h.city);
  const geo =
    h.approxGeo && Number.isFinite(h.approxGeo.lat) && Number.isFinite(h.approxGeo.lng)
      ? {
          "@type": "GeoCoordinates",
          latitude: roundCoord(h.approxGeo.lat),
          longitude: roundCoord(h.approxGeo.lng),
        }
      : undefined;
  const km = h.nearestUniversity ? parseFloat(h.nearestUniversity.distance) : NaN;
  return jsonLd({
    "@type": "LodgingBusiness",
    name: h.title,
    description: h.about || `${h.type} in ${h.area}, ${h.city}, Zambia.`,
    url: abs(`/listing?home=${encodeURIComponent(h.id)}`),
    image: h.photos.slice(0, 5).map((p) => p.src),
    address: {
      "@type": "PostalAddress",
      addressLocality: h.area || h.city,
      ...(region ? { addressRegion: region } : {}),
      addressCountry: "ZM",
    },
    ...(h.city ? { containedInPlace: { "@type": "City", name: h.city } } : {}),
    ...(geo ? { geo } : {}),
    ...(h.nearestUniversity
      ? {
          additionalProperty: [
            {
              "@type": "PropertyValue",
              name: "Nearest university",
              value: h.nearestUniversity.name,
            },
            ...(Number.isFinite(km)
              ? [
                  {
                    "@type": "PropertyValue",
                    name: "Distance to nearest university campus",
                    value: km,
                    unitCode: "KMT",
                    unitText: "km",
                  },
                ]
              : []),
          ],
        }
      : {}),
    priceRange: `From K${h.fromPrice} a month`,
    makesOffer: {
      "@type": "Offer",
      priceCurrency: "ZMW",
      price: h.fromPrice,
      priceSpecification: { "@type": "UnitPriceSpecification", unitText: "MON" },
    },
  });
};
