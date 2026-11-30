import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it.each(["/", "/search", "/listing", "/admin/users", "/admin/users/u-1"])("matches a page for %s instead of falling back to not found", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes(path);

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("opens a team member's drawer from ?member= on the Team page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const match = router.matchRoutes("/admin/team", { member: "t-bupe", other: "x" }).at(-1);

    expect(match?.routeId).toBe("/admin/team");
    expect(match?.search).toMatchObject({ member: "t-bupe" });
  });
});
