import { createFileRoute, redirect } from "@tanstack/react-router";

// A partner now opens in a drawer over the Partners list. Old links to /admin/partners/<id>
// (from the activity log, Finance…) land on the list with that drawer open.
export const Route = createFileRoute("/admin/partners/$id")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/admin/partners", search: { partner: params.id }, replace: true });
  },
});
