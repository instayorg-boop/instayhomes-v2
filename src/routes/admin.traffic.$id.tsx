import { createFileRoute, redirect } from "@tanstack/react-router";

// A traffic source now opens in a drawer over the Traffic sources list. Old links to
// /admin/traffic/<source> (from the overview, Finance…) land on the list with that drawer open.
export const Route = createFileRoute("/admin/traffic/$id")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/admin/traffic", search: { source: params.id }, replace: true });
  },
});
