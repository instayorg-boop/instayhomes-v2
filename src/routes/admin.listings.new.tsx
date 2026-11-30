import { createFileRoute, redirect } from "@tanstack/react-router";

// "Add a listing" now starts in a window over the Listings list (the basics), then carries on in the
// editor (/admin/listings/<id>?step=location). Old links to /admin/listings/new open that window.
export const Route = createFileRoute("/admin/listings/new")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/listings", search: { add: true }, replace: true });
  },
});
