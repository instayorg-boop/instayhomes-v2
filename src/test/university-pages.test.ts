import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { buildLlmsTxt } from "@/lib/llms";
import {
  legacyUniversityRedirect,
  toSearchUrl,
  toUniversityPageUrl,
  universityPagePath,
  universityPageRewrite,
} from "@/lib/university-pages";

const url = (path: string) => new URL(path, "https://instayhomes.com");

describe("University page addresses", () => {
  it("builds the clean address", () => {
    expect(universityPagePath("unza")).toBe("/student-accommodation/unza");
    expect(universityPagePath("dmi-seu")).toBe("/student-accommodation/dmi-seu");
  });

  it("reads a clean address as the search route, keeping filters", () => {
    const u = toSearchUrl(url("/student-accommodation/unza?max=1500"))!;
    expect(u.pathname).toBe("/search");
    expect(u.searchParams.get("university")).toBe("unza");
    expect(u.searchParams.get("max")).toBe("1500");
    expect(toSearchUrl(url("/student-accommodation"))).toBeUndefined();
    expect(toSearchUrl(url("/student-accommodation/unza/extra"))).toBeUndefined();
    expect(toSearchUrl(url("/search?q=kalundu"))).toBeUndefined();
  });

  it("shows a university search as its clean address", () => {
    const u = toUniversityPageUrl(url("/search?university=cbu&max=900"))!;
    expect(u.pathname + u.search).toBe("/student-accommodation/cbu?max=900");
    expect(toUniversityPageUrl(url("/search?q=kalundu"))).toBeUndefined();
    expect(toUniversityPageUrl(url("/listing?home=1"))).toBeUndefined();
  });

  it("redirects only old university addresses", () => {
    expect(legacyUniversityRedirect("https://instayhomes.com/search?university=unza")).toBe(
      "/student-accommodation/unza",
    );
    expect(legacyUniversityRedirect("https://instayhomes.com/search?university=unza&rooms=1")).toBe(
      "/student-accommodation/unza?rooms=1",
    );
    expect(legacyUniversityRedirect("https://instayhomes.com/search?q=unza")).toBeNull();
    expect(
      legacyUniversityRedirect("https://instayhomes.com/student-accommodation/unza"),
    ).toBeNull();
  });

  it("links to the clean address and matches it to the search page", () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      rewrite: universityPageRewrite,
    });
    const location = router.buildLocation({ to: "/search", search: { university: "unza" } });
    expect(location.publicHref).toBe("/student-accommodation/unza");
    const parsed = router.parseLocation({
      pathname: "/student-accommodation/unza",
      search: "",
      hash: "",
      href: "/student-accommodation/unza",
      state: {} as never,
    });
    expect(parsed.pathname).toBe("/search");
    expect(parsed.search).toMatchObject({ university: "unza" });
  });
});

describe("llms.txt", () => {
  const universities = [
    {
      id: "unza",
      short: "UNZA",
      name: "University of Zambia",
      city: "Lusaka",
      logo: "",
      listings: 3,
    },
    {
      id: "cbu",
      short: "CBU",
      name: "Copperbelt University",
      city: "Kitwe",
      logo: "",
      listings: 1,
    },
  ];

  it("lists each university page, the cities and the live homes", () => {
    const text = buildLlmsTxt({
      universities,
      liveHomes: 4,
      prices: { "self-service": 199 },
      guides: [{ slug: "rental-scams", title: "Spotting rental scams" }],
    });
    expect(text).toContain(
      "[Student accommodation near University of Zambia (UNZA)](https://instayhomes.com/student-accommodation/unza): Lusaka, 3 homes",
    );
    expect(text).toContain("It covers Kitwe, Lusaka.");
    expect(text).toContain("There are 4 homes listed right now.");
    expect(text).toContain("K199 for 30 days");
    expect(text).toContain("https://instayhomes.com/blog/rental-scams");
    expect(text).toContain("https://instayhomes.com/pricing");
    expect(text).not.toContain("/plans");
  });

  it("leaves out what the database couldn't answer", () => {
    const text = buildLlmsTxt({ universities: [], liveHomes: null, prices: {}, guides: [] });
    expect(text).not.toContain("## Student accommodation by university");
    expect(text).not.toContain("listed right now");
    expect(text).toContain("K199 for 30 days");
  });
});
