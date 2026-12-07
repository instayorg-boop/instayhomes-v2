import { createFileRoute, redirect } from "@tanstack/react-router";

// A promo code now opens in a drawer over the Promos & partners page. Old links to /admin/promos/<code>
// (from a user's drawer, the overview, the activity log…) land on the list with that drawer open.
export const Route = createFileRoute("/admin/promos/$code")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/admin/promos",
      search: { code: params.code.toUpperCase() },
      replace: true,
    });
  },
});
