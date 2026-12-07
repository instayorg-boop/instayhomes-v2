import { createFileRoute, redirect } from "@tanstack/react-router";

// A university's details and campuses now open in a drawer over the Universities list, and "Add a
// university" is a window there. Old links to /admin/universities/<id> land on the list with it open.
export const Route = createFileRoute("/admin/universities/$id")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/admin/universities",
      search: params.id === "new" ? { add: true } : { university: params.id },
      replace: true,
    });
  },
});
