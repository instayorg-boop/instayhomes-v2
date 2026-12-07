import { createFileRoute, redirect } from "@tanstack/react-router";

// A landlord's details now open in a drawer over the Landlords list, and "Add a landlord" is a
// window there. Old links to /admin/landlords/<id> (the activity log…) land on the list with it open.
export const Route = createFileRoute("/admin/landlords/$id")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/admin/landlords",
      search: params.id === "new" ? { add: true } : { landlord: params.id },
      replace: true,
    });
  },
});
