import { describe, expect, it } from "vitest";
import {
  abs,
  canonical,
  faqLd,
  HERO_DESCRIPTION,
  jsonLd,
  homeLd,
  organizationLd,
  roundCoord,
  shareImage,
} from "@/lib/seo";
import { company } from "@/lib/company";

describe("seo helpers", () => {
  it("builds absolute canonical links", () => {
    expect(abs("/")).toBe("https://instayhomes.com");
    expect(canonical("/blog/x").href).toBe("https://instayhomes.com/blog/x");
  });
  it("keeps the search words in the hero description", () => {
    for (const w of ["hostels", "boarding houses", "student apartments", "Zambia"])
      expect(HERO_DESCRIPTION.toLowerCase()).toContain(w.toLowerCase());
  });
  it("escapes < in JSON-LD so content can't close the script tag", () => {
    expect(jsonLd({ name: "</script><b>" }).children).not.toContain("</script>");
  });
  it("makes FAQ and home structured data", () => {
    expect(JSON.parse(faqLd([["Q?", "A."]]).children).mainEntity[0].name).toBe("Q?");
    const h = JSON.parse(
      homeLd({
        id: "a b",
        title: "T",
        type: "Hostel",
        area: "X",
        city: "Lusaka",
        about: "",
        photos: [],
        fromPrice: 900,
      }).children,
    );
    expect(h.url).toBe("https://instayhomes.com/listing?home=a%20b");
    expect(h["@type"]).toBe("LodgingBusiness");
  });
});

import { socialLinks } from "@/lib/seo";
describe("social links", () => {
  it("keeps only full https links", () => {
    expect(socialLinks({ facebook: "", tiktok: "https://tiktok.com/@x", x: "http://a" })).toEqual([
      ["tiktok", "https://tiktok.com/@x"],
    ]);
  });
});

describe("listing structured data", () => {
  const base = {
    id: "h1",
    title: "Kalingalinga Hostel",
    type: "Hostel",
    area: "Kalingalinga",
    city: "Lusaka",
    about: "",
    photos: [],
    fromPrice: 900,
  };
  it("rounds the map position to about 1 km so the exact spot never reaches the page", () => {
    expect(roundCoord(-15.392871)).toBe(-15.39);
    expect(roundCoord(28.326549)).toBe(28.33);
    const ld = homeLd({ ...base, approxGeo: { lat: -15.392871, lng: 28.326549 } });
    const h = JSON.parse(ld.children);
    expect(h.geo).toEqual({ "@type": "GeoCoordinates", latitude: -15.39, longitude: 28.33 });
    expect(ld.children).not.toContain("392871");
    expect(ld.children).not.toContain("326549");
  });
  it("leaves geo out when there is no position", () => {
    expect(JSON.parse(homeLd(base).children).geo).toBeUndefined();
  });
  it("puts the area in the locality and the province in the region", () => {
    const h = JSON.parse(homeLd(base).children);
    expect(h.address).toEqual({
      "@type": "PostalAddress",
      addressLocality: "Kalingalinga",
      addressRegion: "Lusaka Province",
      addressCountry: "ZM",
    });
    expect(h.containedInPlace).toEqual({ "@type": "City", name: "Lusaka" });
    const kitwe = JSON.parse(homeLd({ ...base, city: "Kitwe" }).children);
    expect(kitwe.address.addressRegion).toBe("Copperbelt Province");
    const unknown = JSON.parse(homeLd({ ...base, city: "Somewhere" }).children);
    expect(unknown.address.addressRegion).toBeUndefined();
  });
  it("names the nearest university and its distance", () => {
    const h = JSON.parse(
      homeLd({
        ...base,
        nearestUniversity: { name: "University of Zambia", distance: "1.2 km" },
      }).children,
    );
    expect(h.additionalProperty[0]).toMatchObject({
      name: "Nearest university",
      value: "University of Zambia",
    });
    expect(h.additionalProperty[1]).toMatchObject({ value: 1.2, unitCode: "KMT" });
  });
});

describe("organisation structured data", () => {
  it("carries the legal name, PACRA number, founding date and WhatsApp contact", () => {
    const o = JSON.parse(organizationLd().children);
    expect(o.legalName).toBe("Instay Homes Limited");
    expect(o.identifier.value).toBe(company.registrationNumber);
    expect(o.foundingDate).toBe("2026-07-06");
    expect(o.contactPoint[0].url).toBe("https://wa.me/260779722215");
  });
  it("has a full Zambian mobile number (260 + 9 digits)", () => {
    expect(company.phone.replace(/\D/g, "")).toMatch(/^260\d{9}$/);
  });
});

import { SELECT } from "@/lib/db/homes";
describe("public listing query", () => {
  it("never asks the database for the exact position", () => {
    const top = SELECT.split("listing_photos")[0]!;
    expect(top).not.toMatch(/\blat\b|\blng\b|\*/);
  });
});

describe("shareImage", () => {
  it("resizes our own R2 photos through Vercel's image endpoint", () => {
    const src = "https://images-dev.instayhomes.com/listings/home-1/photo.jpg";
    expect(shareImage(src)).toBe(
      `https://instayhomes.com/_vercel/image?url=${encodeURIComponent(src)}&w=1200&q=75`,
    );
  });

  it("uses a path for the site's own files", () => {
    expect(shareImage("https://instayhomes.com/coral-heart-door-icon.png", 640)).toBe(
      "https://instayhomes.com/_vercel/image?url=%2Fcoral-heart-door-icon.png&w=640&q=75",
    );
    expect(shareImage("/coral-heart-door-icon.png", 640)).toContain(
      "url=%2Fcoral-heart-door-icon.png",
    );
  });

  it("leaves other hosts alone and refuses non-https or empty sources", () => {
    const unsplash = "https://images.unsplash.com/photo-1?w=1170";
    expect(shareImage(unsplash)).toBe(unsplash);
    expect(shareImage("http://images-dev.instayhomes.com/a.jpg")).toBe("");
    expect(shareImage("https://evilinstayhomes.com/a.jpg")).toBe(
      "https://evilinstayhomes.com/a.jpg",
    );
    expect(shareImage("")).toBe("");
  });
});
