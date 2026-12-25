// Floating "Chat with us" button that opens WhatsApp to the Instay Homes team. It replaces the
// third-party chat widget. Not shown on listing pages, which have their own contact bar.
import { useRouterState } from "@tanstack/react-router";
import { usePostHog } from "@posthog/react";
import { teamChatLink } from "@/components/contact-landlord";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { cn } from "@/lib/utils";

function openingMessage(path: string): string {
  if (path === "/pricing") return "Hi Instay Homes, I have a question about your pricing.";
  return "Hi Instay Homes, I have a question.";
}

export function TeamWhatsAppButton() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const posthog = usePostHog();
  // The plans page has its own WhatsApp buttons, which this one would cover.
  if (path === "/listing" || path.startsWith("/listing/") || path === "/plans") return null;
  const href = teamChatLink(openingMessage(path));
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with the Instay Homes team on WhatsApp"
      onClick={() => posthog?.capture("team_whatsapp_button_clicked", { path })}
      // Below full-screen layers (z-75) and sheets. On /pricing phones, above the sticky pay bar.
      className={cn(
        "fixed right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-[#128C4A] px-3.5 text-sm font-medium text-white shadow-lg transition-[scale,background-color] duration-150 ease-out hover:bg-[#0f7a40] active:scale-[0.97] sm:px-4",
        path === "/pricing" ? "bottom-20 md:bottom-5" : "bottom-5",
      )}
    >
      <WhatsAppIcon className="size-6" />
      <span className="hidden sm:inline">Chat with us</span>
    </a>
  );
}
