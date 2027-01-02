import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { X } from "@/components/icons";
import { SocialLinks } from "@/components/site-footer";
import { button } from "@/components/calm-ui";
import { readRaw, writeRaw } from "@/lib/store";
import mascot from "@/assets/welcome-mascot.png";
import { planPrice } from "@/lib/plus";

const SEEN_KEY = "instayhomes-welcome-seen";

/** Our own friendly mascot: a little house giving a thumbs up. */
function Mascot() {
  return (
    <svg viewBox="0 0 120 120" className="size-28 shrink-0 sm:size-32" aria-hidden>
      <path
        d="M60 14 12 54h12v46a6 6 0 0 0 6 6h60a6 6 0 0 0 6-6V54h12L60 14Z"
        className="fill-primary"
      />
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

const steps = () =>
  [
    [
      "Search for free.",
      "Pick your university and browse hostels and boarding houses near it. Photos, prices and distances cost nothing.",
    ],
    [
      "Pay to contact landlords.",
      `Landlord numbers are locked until you pay ${planPrice("self-service")} for Instay Plus. One payment by MTN, Airtel or Zamtel mobile money, and no auto-renewal.`,
    ],
    [
      "Chat and book a viewing.",
      "Message as many landlords as you like for 30 days. The Money-back Promise covers fake, taken or materially misrepresented homes; routine price updates don't automatically qualify.",
    ],
  ] as const;

/** A small card in the corner on a first visit: how the site works, plus where to find us. */
export function WelcomeCard() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  // Not over the plans page either: it would cover the home they are asking about.
  const quiet = path === "/login" || path === "/plans" || path.startsWith("/claim");

  useEffect(() => {
    if (readRaw(SEEN_KEY)) return;
    const t = setTimeout(() => setOpen(true), 1500);
    return () => clearTimeout(t);
  }, []);

  // Page behind stays put while the card is up.
  useEffect(() => {
    if (!open || quiet) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, quiet]);

  if (!open || quiet) return null;
  const close = () => {
    writeRaw(SEEN_KEY, "1");
    setOpen(false);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="How Instay Homes works"
        className="relative m-auto w-full max-w-lg rounded-md bg-card text-card-foreground shadow-2xl"
      >
        <header className="relative border-b px-5 py-3.5 sm:px-7">
          <h2 className="type-page pr-10">How it works.</h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute right-2 top-1.5 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted md:top-2.5 md:size-9"
          >
            <X className="size-4" />
          </button>
        </header>
        <ol className="grid gap-3 px-5 py-4 sm:px-7">
          {steps().map(([t, d], i) => (
            <li key={t} className="flex items-baseline gap-3">
              <span className="w-5 shrink-0 text-2xl font-medium leading-none text-primary">
                {i + 1}
              </span>
              <p className="text-muted-foreground">
                <span className="font-semibold text-foreground">{t}</span> {d}
              </p>
            </li>
          ))}
        </ol>
        <div className="px-5 pb-4 sm:px-7">
          <button
            type="button"
            autoFocus
            onClick={close}
            className={`${button.primary} h-11 w-full`}
          >
            Got it
          </button>
        </div>
        <footer className="border-t px-5 pb-5 pt-4 sm:px-7">
          <p className="text-xs text-muted-foreground">Find us on</p>
          <div className="-mb-1 -ml-2">
            <SocialLinks />
          </div>
        </footer>
        {/* Sits in the bottom corner with a thumb poking out past the card edge. */}
        <img
          src={mascot}
          alt=""
          width={180}
          height={81}
          className="pointer-events-none absolute -right-3 bottom-0 h-auto w-32 min-[400px]:w-36 sm:-right-6 sm:w-52"
        />
      </section>
    </div>
  );
}
