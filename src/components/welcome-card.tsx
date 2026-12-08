import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { X } from "@/components/icons";
import { SocialLinks } from "@/components/site-footer";
import { button } from "@/components/calm-ui";
import { readRaw, writeRaw } from "@/lib/store";
import mascot from "@/assets/welcome-mascot.png";

const SEEN_KEY = "instayhomes-welcome-seen";

const steps = [
  [
    "Search for free.",
    "Pick your university and browse hostels and boarding houses near it. Photos, prices and distances cost nothing.",
  ],
  [
    "Pay to contact landlords.",
    "Landlord numbers are locked until you pay K199 for Instay Plus. One payment by MTN, Airtel or Zamtel mobile money, and no auto-renewal.",
  ],
  [
    "Chat and book a viewing.",
    "Message as many landlords as you like for 30 days. If a hostel is fake, taken or not as shown, you get your money back.",
  ],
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
          {steps.map(([t, d], i) => (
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
