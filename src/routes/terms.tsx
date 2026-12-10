import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { terms } from "@/lib/legal";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of use | Instay Homes" },
      { property: "og:title", content: "Terms of use | Instay Homes" },
      { property: "og:description", content: "The terms for using Instay Homes and Instay Plus." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "The terms for using Instay Homes and Instay Plus." },
    ],
  }),
  component: () => <LegalPage doc={terms} current="terms" />,
});
