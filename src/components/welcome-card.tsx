import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { X } from "@/components/icons";
import { SocialLinks } from "@/components/site-footer";
import { button } from "@/components/calm-ui";
import { readRaw, writeRaw } from "@/lib/store";

const SEEN_KEY = "instayhomes-welcome-seen";

/** Our own friendly mascot: a little house giving a thumbs up. */
function Mascot() {
  return (
    <svg viewBox="0 0 120 120" className="size-24 shrink-0 sm:size-28" aria-hidden>
      <path d="M60 14 12 54h12v46a6 6 0 0 0 6 6h60a6 6 0 0 0 6-6V54h12L60 14Z" fill="#16a34a" />
      <rect x="30" y="54" width="60" height="46" rx="6" fill="#dcfce7" />
      <circle cx="48" cy="74" r="4" fill="#14532d" />
      <circle cx="72" cy="74" r="4" fill="#14532d" />
      <path
        d="M48 87c6 7 18 7 24 0"
        fill="none"
        stroke="#14532d"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M96 66c0-4 3-7 6-7 4 0 5 3 4 7l-1 5h8c3 0 5 3 4 6l-4 14c-1 3-3 4-6 4H98V71l-2-1v-4Z"
        fill="#fcd34d"
        stroke="#b45309"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const points = [
  ["Browse free", "Search homes near your university. No account needed."],
  ["Checked landlords", "We check landlords before they list."],
  ["Chat on WhatsApp", "Instay Plus (K199, 30 days) lets you message them directly."],
  ["Money-back Promise", "Fake, taken or not as shown? You get your money back."],
] as const;

/** A small card in the corner on a first visit: how the site works, plus where to find us. */
export function WelcomeCard() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const quiet = path === "/login" || path.startsWith("/claim");

  useEffect(() => {
    if (readRaw(SEEN_KEY)) return;
    const t = setTimeout(() => setOpen(true), 1500);
    return () => clearTimeout(t);
  }, []);

  if (!open || quiet) return null;
  const close = () => {
    writeRaw(SEEN_KEY, "1");
    setOpen(false);
  };
  return (
    <section
      role="dialog"
      aria-label="Welcome to Instay Homes"
      className="fixed inset-x-3 bottom-3 z-50 max-w-md rounded-2xl border bg-card p-4 text-card-foreground shadow-xl sm:inset-x-auto sm:bottom-5 sm:left-5 sm:p-5"
    >
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="absolute right-2 top-2 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted md:size-9"
      >
        <X className="size-4" />
      </button>
      <div className="flex items-end gap-2">
        <div className="min-w-0 pr-8">
          <h2 className="type-subtitle">Welcome to Instay Homes</h2>
          <ul className="mt-2 space-y-1.5 text-[13px] text-muted-foreground">
            {points.map(([t, d]) => (
              <li key={t}>
                <span className="font-medium text-foreground">{t}.</span> {d}
              </li>
            ))}
          </ul>
        </div>
        <Mascot />
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Find us on</p>
          <div className="-ml-2 -mb-1">
            <SocialLinks />
          </div>
        </div>
        <button type="button" onClick={close} className={button.primary}>
          Got it
        </button>
      </div>
    </section>
  );
}
