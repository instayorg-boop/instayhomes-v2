import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it.each([
    "/",
    "/search",
    "/listing",
    "/about",
    "/help",
    "/contact",
    "/money-back",
    "/landlords",
    "/admin/users",
    "/admin/users/u-1",
  ])("matches a page for %s instead of falling back to not found", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes(path);

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each([
    [{ mode: "login" }, "login"],
    [{ mode: "signup" }, "signup"],
    [{}, "signup"],
  ] as const)("preserves the selected login mode %o", (search, mode) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/login", search).at(-1)?.search).toMatchObject({ mode });
  });

  it("opens a team member's drawer from ?member= on the Team page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const match = router.matchRoutes("/admin/team", { member: "t-bupe", other: "x" }).at(-1);

    expect(match?.routeId).toBe("/admin/team");
    expect(match?.search).toMatchObject({ member: "t-bupe" });
  });

  it.each([
    "/admin",
    "/admin/reports",
    "/admin/reports/rep-1",
    "/admin/blog",
    "/admin/blog/new",
    "/admin/activity",
  ])("matches the admin page %s", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("opens a report's drawer from ?report=, and keeps old ?mine=true links working", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const match = router
      .matchRoutes("/admin/reports", { report: "rep-2", mine: "true", status: "nope" })
      .at(-1);

    expect(match?.routeId).toBe("/admin/reports/");
    expect(match?.search).toMatchObject({ report: "rep-2", assigned: "me" });
  });

  it("opens an activity log entry from ?entry=", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(
      router.matchRoutes("/admin/activity", { entry: "log-seed-1" }).at(-1)?.search,
    ).toMatchObject({ entry: "log-seed-1" });
  });

  it.each([
    "/admin/listings",
    "/admin/listings/kabulonga-house",
    "/admin/listings/new",
    "/admin/landlords",
    "/admin/landlords/ll-daniel",
    "/admin/universities",
    "/admin/universities/unza",
  ])("matches an Inventory page for %s", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each([
    ["/admin/listings/", { listing: "kabulonga-house" }, { listing: "kabulonga-house" }],
    [
      "/admin/landlords/",
      { landlord: "ll-daniel", status: "verified" },
      { landlord: "ll-daniel", status: "verified" },
    ],
    ["/admin/universities/", { university: "unza", add: "1" }, { university: "unza", add: true }],
  ] as const)(
    "opens the Inventory drawer from the search params on %s",
    (path, search, expected) => {
      const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

      const match = router.matchRoutes(path, search).at(-1);

      expect(match?.routeId).toBe(path);
      expect(match?.search).toMatchObject(expected);
    },
  );

  it.each([
    ["/admin/promos/", { code: "UNZA25" }, "code", "UNZA25"],
    ["/admin/promos/", { partner: "partner-mwila" }, "partner", "partner-mwila"],
    ["/admin/partners/", { partner: "partner-mwila" }, "partner", "partner-mwila"],
    ["/admin/traffic/", { source: "instagram" }, "source", "instagram"],
    ["/admin/finance/payments", { payment: "pay-1" }, "payment", "pay-1"],
    ["/admin/finance/expenses", { expense: "exp-1" }, "expense", "exp-1"],
  ])("opens a Money drawer from the search on %s", (path, search, key, value) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const match = router.matchRoutes(path, search).at(-1);

    expect(match?.routeId).toBe(path);
    expect(match?.search).toMatchObject({ [key]: value });
  });

  it.each(["/admin/promos/UNZA25", "/admin/partners/partner-mwila", "/admin/traffic/instagram"])(
    "still matches the old record link %s",
    (path) => {
      const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

      expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe(rootRouteId);
    },
  );
});
