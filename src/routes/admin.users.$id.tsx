import { createFileRoute, redirect } from "@tanstack/react-router";

// A person's details now open in a drawer over the Users list. Old links to /admin/users/<id>
// (from Finance, Reports, the activity log…) land on the list with that drawer open.
export const Route = createFileRoute("/admin/users/$id")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/admin/users", search: { user: params.id }, replace: true });
  },
});
