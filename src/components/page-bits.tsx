import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";

/** Section heading used on the home page and every marketing page. */
export const sectionTitle =
  "text-[26px] font-medium leading-tight tracking-[-0.045em] text-balance md:text-[44px] md:leading-none";

/** Big all-caps page headline, centred, with an optional red second line. */
export function PageHero({
  title,
  accent,
  sub,
  children,
}: {
  title: ReactNode;
  accent?: ReactNode;
  sub?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-4xl px-5 pb-10 pt-12 text-center md:pb-14 md:pt-20">
      <h1 className="text-[34px] font-medium uppercase leading-[0.95] tracking-[-0.06em] text-balance sm:text-6xl md:text-[80px]">
        {title}
        {accent && (
          <>
            <br />
            <span className="text-primary">{accent}</span>
          </>
        )}
      </h1>
      {sub && (
        <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-pretty text-muted-foreground md:mt-6 md:text-lg">
          {sub}
        </p>
      )}
      {children}
    </section>
  );
}

/** Photo card with a line and a button, the last thing before the footer. Same look as the
 *  home page's closing card: edge to edge on phones, rounded inside the page on larger screens. */
export function PhotoCta({
  photo,
  alt,
  title,
  sub,
  children,
}: {
  photo: string;
  alt: string;
  title: ReactNode;
  sub?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto mt-14 max-w-7xl sm:px-12 md:mt-24">
      <div className="relative flex min-h-[360px] items-end overflow-hidden text-white md:min-h-[420px] md:items-center md:rounded-[28px]">
        <img
          src={photo}
          alt={alt}
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,rgba(0,0,0,0.65)_0%,rgba(0,0,0,0.2)_55%,rgba(0,0,0,0)_100%)] md:bg-[linear-gradient(90deg,rgba(0,0,0,0.65)_0%,rgba(0,0,0,0.3)_45%,rgba(0,0,0,0)_75%)]"
        />
        <div className="relative max-w-lg px-5 pb-8 pt-7 sm:px-12 md:p-16">
          <p className="text-balance text-[28px] font-medium leading-[1.03] tracking-[-0.05em] md:text-[48px]">
            {title}
          </p>
          {sub && (
            <p className="mt-2 text-[15px] font-semibold text-pretty md:mt-4 md:text-lg">{sub}</p>
          )}
          <div className="mt-5 flex flex-wrap gap-3 md:mt-6">{children}</div>
        </div>
      </div>
    </section>
  );
}

/** Photo band: edge to edge on phones, rounded inside the page on larger screens. */
export function PhotoBand({
  photo,
  alt,
  className = "",
  children,
}: {
  photo: string;
  alt: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section className="mx-auto mt-14 max-w-7xl sm:px-12 md:mt-24">
      <div
        className={`relative flex min-h-[340px] items-end overflow-hidden text-white md:min-h-[480px] md:rounded-[28px] ${className}`}
      >
        <img
          src={photo}
          alt={alt}
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
        {children && (
          <>
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.05)_25%,rgba(0,0,0,0.78)_100%)]"
            />
            <div className="relative w-full p-6 md:p-14">{children}</div>
          </>
        )}
      </div>
    </section>
  );
}

/** Light-red tick list, as in Money-back Promise. */
export function TickList({ items, className = "" }: { items: ReactNode[]; className?: string }) {
  return (
    <ul className={`flex flex-col gap-3.5 ${className}`}>
      {items.map((item, i) => (
        <li key={i} className="flex gap-3 text-[15px] leading-snug md:text-[17px]">
          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Check className="size-3" strokeWidth={3} />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export type FaqItem = { id: string; q: string; a: ReactNode };

/** Questions that open smoothly, one at a time. */
export function FaqList({
  items,
  defaultOpen = items[0]?.id ?? null,
  className = "",
}: {
  items: FaqItem[];
  defaultOpen?: string | null;
  className?: string;
}) {
  const [open, setOpen] = useState<string | null>(defaultOpen);
  const reduceMotion = useReducedMotion();
  return (
    <div className={`border-t ${className}`}>
      {items.map((item) => (
        <div key={item.id} className="border-b">
          <button
            type="button"
            onClick={() => setOpen(open === item.id ? null : item.id)}
            aria-expanded={open === item.id}
            className="flex min-h-12 w-full items-center justify-between gap-4 rounded-sm py-4 text-left text-base font-semibold text-balance outline-none transition-colors duration-150 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:py-5 md:text-lg"
          >
            {item.q}
            <Plus
              aria-hidden
              className={`size-5 shrink-0 transition-transform duration-200 ease-out motion-reduce:transition-none ${open === item.id ? "rotate-45" : ""}`}
            />
          </button>
          <AnimatePresence initial={false}>
            {open === item.id && (
              <motion.div
                key="answer"
                className="overflow-hidden"
                initial={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                animate={
                  reduceMotion
                    ? { opacity: 1, transition: { duration: 0.15 } }
                    : {
                        height: "auto",
                        opacity: 1,
                        transition: { duration: 0.28, ease: [0.32, 0.72, 0, 1] },
                      }
                }
                exit={
                  reduceMotion
                    ? { opacity: 0, transition: { duration: 0.1 } }
                    : {
                        height: 0,
                        opacity: 0,
                        transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] },
                      }
                }
              >
                <div className="max-w-2xl pb-5 text-[15px] leading-relaxed text-pretty text-muted-foreground md:text-[17px]">
                  {item.a}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

export const pillButton =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 font-semibold outline-none transition-[scale,background-color,border-color] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97] motion-reduce:active:scale-100 md:px-8 md:py-4 md:text-lg";

/** The red "Find a room" button. */
export function FindRoomButton({ label = "Find a room" }: { label?: string }) {
  return (
    <Link
      to="/search"
      className={`${pillButton} bg-primary text-primary-foreground hover:bg-primary/90`}
    >
      {label} <ArrowRight className="size-[18px]" />
    </Link>
  );
}
