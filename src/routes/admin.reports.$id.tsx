import { createFileRoute, redirect } from "@tanstack/react-router";

// A report now opens in a drawer over the Reports list. Old links to /admin/reports/<id> (from the
// activity log, bookmarks…) land on the list with that drawer open.
export const Route = createFileRoute("/admin/reports/$id")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/admin/reports", search: { report: params.id }, replace: true });
  },
});
