import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { privacy } from "@/lib/legal";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy policy | Instay Homes" },
      { property: "og:title", content: "Privacy policy | Instay Homes" },
      {
        property: "og:description",
        content: "What data Instay Homes collects, how we use it, and your rights.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content: "What data Instay Homes collects, how we use it, and your rights.",
      },
    ],
  }),
  component: () => <LegalPage doc={privacy} current="privacy" />,
});
