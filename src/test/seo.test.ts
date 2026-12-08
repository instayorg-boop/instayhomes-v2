import { describe, expect, it } from "vitest";
import { abs, canonical, faqLd, HERO_DESCRIPTION, jsonLd, homeLd } from "@/lib/seo";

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
