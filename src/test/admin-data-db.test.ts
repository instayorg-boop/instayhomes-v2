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
  setPartnersForTests,
  setPromoActive,
} from "@/lib/admin-partners";
import { samplePromos as promos } from "./fixtures/admin-promos";
import { samplePartners } from "./fixtures/admin-partners";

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
    const text = blocksToText([
      { type: "h2", text: "Title" },
      { type: "p", text: "Intro line" },
      { type: "checklist", items: ["a", "b"] },
      { type: "quote", text: "Quote" },
    ]);
    expect(blocksToText(textToBlocks(text))).toBe(text);
  });
  it("shows only published rows from the database, newest first, and nothing without one", () => {
    expect(publicGuides(null)).toEqual([]);
    expect(publicGuides([])).toEqual([]);
    const post = (slug: string, published: string, body = "Some text."): PublishedPost => ({
      slug,
      title: `Title ${slug}`,
      dek: "d",
      category: "Money",
      image: null,
      imageAlt: "",
      body,
      published,
    });
    const rows = publicGuides([post("old", "2026-10-01"), post("new", "2026-11-01")]);
    expect(rows.map((g) => g.slug)).toEqual(["new", "old"]);
    expect(rows[0]!.title).toBe("Title new");
    expect(guideFromPost(post("x", "2026-11-01", "Rewritten text.")).body).toEqual([
      { type: "p", text: "Rewritten text." },
    ]);
    expect(guideFromPost(post("x", "2026-11-01")).image).toBe("");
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
        visits: 7,
      }),
    ).toEqual({
      id: "c",
      source: "tiktok",
      name: "N",
      slug: "n-1",
      createdBy: "Me",
      createdAt: "t",
      visits: 7,
    });
    // Rows read before the visits column existed count as no visits.
    const older = campaignFromRow({
      id: "c",
      source: "tiktok",
      name: "N",
      slug: "n-1",
      created_by: "Me",
      created_at: "t",
    });
    expect(older.visits).toBe(0);
  });
  it("a new code linked to a partner joins that partner's codes; pausing a code is kept", () => {
    resetPartners();
    setPartnersForTests({ partners: samplePartners, promos });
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
