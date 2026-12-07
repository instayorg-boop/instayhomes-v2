import { describe, expect, it } from "vitest";
import {
  blocksToText,
  guides,
  guideFromPost,
  publicGuides,
  textToBlocks,
  type PublishedPost,
} from "@/lib/guides-content";
import { postFromRow, postProblem, type PostRow } from "@/lib/db/blog";
import { partnersFromRows, promoFromRow, promoToRow, type PromoRow } from "@/lib/db/partners";
import { campaignFromRow } from "@/lib/db/campaigns";
import {
  addPromo,
  readPartners,
  readPromos,
  resetPartners,
  setPromoActive,
} from "@/lib/admin-partners";
import { promos } from "@/lib/admin-sample";

describe("blog text and blocks", () => {
  it("turns editor text into blocks", () => {
    expect(textToBlocks("## Title\nIntro line\nmore\n\n- a\n- b\n\n> Quote")).toEqual([
      { type: "h2", text: "Title" },
      { type: "p", text: "Intro line more" },
      { type: "checklist", items: ["a", "b"] },
      { type: "quote", text: "Quote" },
    ]);
  });
  it("round-trips text made from blocks", () => {
    const text = blocksToText(guides[0]!.body);
    expect(blocksToText(textToBlocks(text))).toBe(text);
  });
  it("shows the written articles without a database, and rows from the database with one", () => {
    expect(publicGuides(null)).toBe(guides);
    const g = guides[0]!;
    const same: PublishedPost = {
      slug: g.slug,
      title: "New title",
      dek: g.dek,
      category: g.category,
      image: null,
      imageAlt: "",
      body: blocksToText(g.body),
      published: g.published,
    };
    const [rich] = publicGuides([same]);
    expect(rich!.title).toBe("New title");
    expect(rich!.inShort).toEqual(g.inShort); // text unchanged: keeps the written layout
    const [edited] = publicGuides([{ ...same, body: "Rewritten text." }]);
    expect(edited!.inShort).toEqual([]);
    expect(edited!.body).toEqual([{ type: "p", text: "Rewritten text." }]);
    expect(publicGuides([])).toEqual([]);
    expect(guideFromPost(same).image).toMatch(/^https:/);
  });
  it("maps rows and checks a post before saving", () => {
    const row: PostRow = {
      slug: "a-post",
      title: "A post",
      dek: "d",
      category: "Money",
      image: null,
      image_alt: "",
      body: "text",
      status: "published",
      published_on: "2026-11-01",
      created_at: "2026-11-01T00:00:00Z",
      updated_at: "2026-11-02T00:00:00Z",
    };
    expect(postFromRow(row)).toMatchObject({
      slug: "a-post",
      status: "published",
      published: "2026-11-01",
    });
    const p = postFromRow(row);
    expect(postProblem(p)).toBeNull();
    expect(postProblem({ ...p, slug: "New Slug" })).toMatch(/web address/);
    expect(postProblem({ ...p, slug: "new" })).toMatch(/web address/);
    expect(postProblem({ ...p, title: " " })).toMatch(/title/);
  });
});

describe("partners, promo codes and campaigns", () => {
  it("builds a partner's codes from promo_codes.partner_id", () => {
    const codes: PromoRow[] = [
      {
        code: "A1",
        type: "percent",
        value: "10",
        plans: ["self-service"],
        usage_limit: null,
        starts: "2026-01-01",
        ends: "2026-02-01",
        partner_id: "p1",
        active: true,
      },
      {
        code: "B2",
        type: "fixed",
        value: 50,
        plans: [],
        usage_limit: 5,
        starts: "2026-01-01",
        ends: "2026-02-01",
        partner_id: null,
        active: false,
      },
    ];
    const [p] = partnersFromRows(
      [
        {
          id: "p1",
          name: "P",
          contact_name: "",
          phone: "",
          email: "",
          rule: { kind: "none" },
          notes: "",
          created_at: "x",
        },
      ],
      codes,
    );
    expect(p!.promoCodes).toEqual(["A1"]);
    const rec = promoFromRow(codes[0]!);
    expect(rec).toMatchObject({ code: "A1", value: 10, limit: null, partnerId: "p1" });
    expect(promoToRow(promoFromRow(codes[1]!))).toMatchObject({ usage_limit: 5, partner_id: null });
  });
  it("maps a campaign row", () => {
    expect(
      campaignFromRow({
        id: "c",
        source: "tiktok",
        name: "N",
        slug: "n-1",
        created_by: "Me",
        created_at: "t",
      }),
    ).toEqual({
      id: "c",
      source: "tiktok",
      name: "N",
      slug: "n-1",
      createdBy: "Me",
      createdAt: "t",
    });
  });
  it("a new code linked to a partner joins that partner's codes; pausing a code is kept", () => {
    resetPartners();
    addPromo({
      ...promos[0]!,
      code: "NEWCODE",
      partnerId: "partner-mwila",
      partner: null,
      uses: [],
    });
    expect(readPartners().find((p) => p.id === "partner-mwila")!.promoCodes).toContain("NEWCODE");
    expect(readPromos().find((c) => c.code === "NEWCODE")).toMatchObject({
      partner: "Mwila (TikTok)",
      uses: [],
    });
    setPromoActive("NEWCODE", false);
    expect(readPromos().find((c) => c.code === "NEWCODE")!.active).toBe(false);
    resetPartners();
  });
});
