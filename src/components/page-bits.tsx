import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Plus } from "@/components/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { button } from "@/components/calm-ui";

/** The content panel every page sits in: 16px corners and an 8px inset on large screens, edge to
 *  edge below. `overflow-clip` rounds photos without breaking sticky parts inside. */
export function PagePanel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`overflow-clip border-y bg-background lg:mx-2 lg:rounded-2xl lg:border ${className}`}
    >
      {children}
    </div>
  );
}

/** Section heading used on the home page and every marketing page. */
export const sectionTitle = "type-heading text-balance";

/** The page's header band: title, one muted line, actions, and a bottom border. */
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
    <section className="border-b px-4 py-4 sm:px-6">
      <div className="mx-auto flex max-w-[1104px] flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="type-page">
            {title}
            {accent && <> {accent}</>}
          </h1>
          {sub && <p className="mt-1 max-w-2xl text-muted-foreground">{sub}</p>}
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </section>
  );
}

/** Photo card with a line and a button, the last thing before the footer. */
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
    <section className="mx-auto mt-8 max-w-6xl px-4 sm:px-6">
      <div className="relative flex min-h-72 items-end overflow-hidden rounded-2xl text-white">
        <img
          src={photo}
          alt={alt}
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
        <div aria-hidden className="absolute inset-0 bg-black/45" />
        <div className="relative max-w-lg p-5 sm:p-6">
          <p className="type-page text-balance">{title}</p>
          {sub && <p className="mt-1 text-pretty">{sub}</p>}
          <div className="mt-4 flex flex-wrap gap-2">{children}</div>
        </div>
      </div>
    </section>
  );
}

/** Photo band inside the page, with optional text over its foot. */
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
    <section className="mx-auto mt-5 max-w-6xl px-4 sm:px-6">
      <div
        className={`relative flex min-h-64 items-end overflow-hidden rounded-2xl text-white md:min-h-80 ${className}`}
      >
        <img
          src={photo}
          alt={alt}
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
        {children && (
          <>
            <div aria-hidden className="absolute inset-0 bg-black/45" />
            <div className="relative w-full p-5 sm:p-6">{children}</div>
          </>
        )}
      </div>
    </section>
  );
}

/** Tick list, as in the Money-back Promise. */
export function TickList({ items, className = "" }: { items: ReactNode[]; className?: string }) {
  return (
    <ul className={`flex flex-col gap-3 ${className}`}>
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5">
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-tint text-primary">
            <Check className="size-3" />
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
    <div className={`divide-y overflow-hidden rounded-2xl border bg-card ${className}`}>
      {items.map((item) => (
        <div key={item.id}>
          <button
            type="button"
            onClick={() => setOpen(open === item.id ? null : item.id)}
            aria-expanded={open === item.id}
            className="flex min-h-12 w-full items-center justify-between gap-4 px-4 py-3 text-left font-medium text-balance transition-colors duration-150 hover:bg-muted focus-visible:-outline-offset-2!"
          >
            {item.q}
            <Plus
              aria-hidden
              className={`size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out motion-reduce:transition-none ${open === item.id ? "rotate-45" : ""}`}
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
                <div className="max-w-2xl px-4 pb-4 text-pretty text-muted-foreground">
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

/** Pill shape for links that add their own colours. */
export const pillButton =
  "inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition-[scale,background-color,color,border-color] duration-150 ease-out active:scale-[0.97]";

/** The red "Find a room" button. */
export function FindRoomButton({ label = "Find a room" }: { label?: string }) {
  return (
    <Link to="/search" className={button.primary}>
      {label} <ArrowRight className="size-4" />
    </Link>
  );
}
