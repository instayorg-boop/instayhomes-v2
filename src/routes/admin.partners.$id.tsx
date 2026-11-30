import { createFileRoute, redirect } from "@tanstack/react-router";

// A partner opens in a drawer on the Promos & partners page. Old links to /admin/partners/<id>
// (from the activity log, Finance…) go straight there with that drawer open.
export const Route = createFileRoute("/admin/partners/$id")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/admin/promos", search: { partner: params.id }, replace: true });
  },
});
