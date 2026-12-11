import { describe, expect, it } from "vitest";
import { parseInline, plainText, safeHref } from "@/lib/inline-text";
import { guideFromPost, wordCount } from "@/lib/guides-content";

describe("blog inline marks", () => {
  it("turns **bold** and [words](address) into parts", () => {
    expect(
      parseInline("**Power:** ask [ZESCO](https://www.zesco.co.zm/x) or see [homes](/search)."),
    ).toEqual([
      { type: "bold", text: "Power:" },
      { type: "text", text: " ask " },
      { type: "link", text: "ZESCO", href: "https://www.zesco.co.zm/x", external: true },
      { type: "text", text: " or see " },
      { type: "link", text: "homes", href: "/search", external: false },
      { type: "text", text: "." },
    ]);
  });

  it("only links site paths and https pages", () => {
    expect(safeHref("/search?university=unza")).toBe("/search?university=unza");
    expect(safeHref("https://unza.zm/node/910")).toBe("https://unza.zm/node/910");
    expect(safeHref("//evil.example")).toBeNull();
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("http://unza.zm")).toBeNull();
    expect(parseInline("[click](javascript:void)")).toEqual([{ type: "text", text: "click" }]);
  });

  it("leaves text without marks alone", () => {
    expect(parseInline("Plain text, 5 * 3 and [brackets].")).toEqual([
      { type: "text", text: "Plain text, 5 * 3 and [brackets]." },
    ]);
  });

  it("counts the words a reader sees", () => {
    expect(plainText("See [our homes](/search?university=unza) **now**")).toBe("See our homes now");
    expect(wordCount("See [our homes](/search?university=unza) **now**")).toBe(4);
  });

  it("shows the edit date only when it is after publishing", () => {
    const base = {
      slug: "x",
      title: "X",
      dek: "",
      category: "Money" as const,
      image: null,
      imageAlt: "",
      body: "Text.",
      published: "2026-12-11",
    };
    expect(guideFromPost({ ...base, updated: "2026-12-20" }).updated).toBe("2026-12-20");
    expect(guideFromPost({ ...base, updated: "2026-12-01" }).updated).toBe("2026-12-11");
    expect(guideFromPost(base).updated).toBe("2026-12-11");
  });
});
