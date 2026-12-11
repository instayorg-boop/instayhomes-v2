import { describe, expect, it } from "vitest";
import { Route } from "@/routes/listing";
import { fixtureHome } from "./fixtures/homes";

type Meta = { name?: string; property?: string; content?: string; title?: string };

const headFor = (home: typeof fixtureHome) => {
  const head = Route.options.head as unknown as (ctx: unknown) => { meta: Meta[] };
  return head({
    match: { search: { home: home.id } },
    loaderData: { home, nearShort: "UNZA", nearName: "University of Zambia" },
  }).meta;
};
const tag = (meta: Meta[], key: string) =>
  meta.find((m) => m.property === key || m.name === key)?.content;

describe("listing link preview", () => {
  const home = {
    ...fixtureHome,
    photos: [
      { src: "https://images-dev.instayhomes.com/listings/x/cover.jpg", alt: "Front gate" },
      ...fixtureHome.photos,
    ],
    approxGeo: { lat: -15.41, lng: 28.33 },
  };
  const meta = headFor(home);

  it("gives chat apps the cover photo, resized, with the listing's facts", () => {
    expect(tag(meta, "og:image")).toBe(
      `https://instayhomes.com/_vercel/image?url=${encodeURIComponent(home.photos[0]!.src)}&w=1200&q=75`,
    );
    expect(tag(meta, "og:image:alt")).toBe("Front gate");
    expect(tag(meta, "og:title")).toBe(`${home.title} near UNZA | Instay Homes`);
    expect(tag(meta, "og:url")).toBe(
      `https://instayhomes.com/listing?home=${encodeURIComponent(home.id)}`,
    );
    expect(tag(meta, "og:site_name")).toBe("Instay Homes");
    expect(tag(meta, "twitter:card")).toBe("summary_large_image");
    const description = tag(meta, "og:description") ?? "";
    expect(description).toContain(home.area);
    expect(description).toContain("a month");
    expect(description).toContain("from UNZA");
  });

  it("never puts the position or the landlord's contact in a tag", () => {
    const all = JSON.stringify(meta);
    for (const secret of [
      home.landlord.whatsapp,
      home.landlord.phone,
      String(home.approxGeo.lat),
      String(home.approxGeo.lng),
    ].filter(Boolean))
      expect(all).not.toContain(secret);
  });

  it("falls back to a small card when the home has no photo", () => {
    const bare = headFor({ ...home, photos: [] });
    expect(tag(bare, "og:image")).toBeUndefined();
    expect(tag(bare, "twitter:card")).toBe("summary");
  });
});
