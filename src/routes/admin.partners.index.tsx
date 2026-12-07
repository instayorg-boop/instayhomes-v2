import { createFileRoute, redirect } from "@tanstack/react-router";

type Search = { partner?: string | undefined };

// Partners now live on the Promos & partners page, next to their codes. Old links to
// /admin/partners (with or without ?partner=<id>) land there, with that partner's drawer open.
export const Route = createFileRoute("/admin/partners/")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    partner: typeof s["partner"] === "string" && s["partner"] ? s["partner"] : undefined,
  }),
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/admin/promos",
      search: search.partner ? { partner: search.partner } : {},
      replace: true,
    });
  },
});
