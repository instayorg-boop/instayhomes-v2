// The phone menu: a full-screen sheet. Page links are big and easy to hit, the account sits
// below them as a short list, and the main actions are pinned to the bottom, where thumbs are.
// The close button sits exactly where the menu button was, so opening and closing is one spot.
import { Link, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Heart, LogOut, ShieldCheck, UserRound, X } from "lucide-react";
import { useEffect, useRef, type ComponentType, type ReactNode } from "react";
import { PlusChip, useLoginLink, useSignOut } from "@/components/account-menu";
import { useSavedIds } from "@/lib/activity";
import { usePlusStatus, useSignedInUser } from "@/lib/plus";

const ease = [0.23, 1, 0.32, 1] as const;
const pagePaths: Record<string, string> = { Pricing: "/pricing", Blog: "/blog", Help: "/help" };

export function MobileMenu({
  open,
  items,
  onClose,
  onNavigate,
}: {
  open: boolean;
  items: string[];
  onClose: () => void;
  onNavigate: (event: React.MouseEvent, item: string) => void;
}) {
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // While open: no page scroll behind it, Escape closes, focus starts on the close button.
  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  // Links rise in one after another, quickly; with reduced motion they only fade.
  const rise = (i: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 10 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease, delay: 0.04 + i * 0.035 } },
  });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-x-0 top-0 z-50 flex h-dvh flex-col bg-background text-foreground md:hidden"
          initial={{ opacity: 0, y: reduce ? 0 : -8 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease } }}
          exit={{ opacity: 0, y: reduce ? 0 : -6, transition: { duration: 0.15, ease } }}
        >
          <div className="flex h-16 shrink-0 items-center justify-between px-5 sm:px-12">
            <Link
              to="/"
              onClick={onClose}
              className="font-display text-[22px] tracking-wide text-primary"
            >
              INSTAYHOMES
            </Link>
            <button
              ref={closeRef}
              type="button"
              aria-label="Close menu"
              onClick={onClose}
              className="flex size-10 items-center justify-center rounded-full bg-muted outline-none transition-[scale] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-foreground active:scale-95"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-4 pt-6 sm:px-12">
            <nav aria-label="Menu navigation">
              <ul>
                {items.map((item, i) => {
                  const here =
                    pagePaths[item] !== undefined && pathname.startsWith(pagePaths[item]);
                  return (
                    <motion.li key={item} {...rise(i)}>
                      <a
                        href="#"
                        aria-current={here ? "page" : undefined}
                        onClick={(event) => onNavigate(event, item)}
                        className={`group flex items-center justify-between py-2.5 text-[30px] font-medium leading-tight tracking-[-0.045em] transition-colors active:text-primary ${
                          here ? "text-primary" : ""
                        }`}
                      >
                        {item}
                        {here && <span className="size-2 rounded-full bg-primary" aria-hidden />}
                      </a>
                    </motion.li>
                  );
                })}
              </ul>
            </nav>

            <motion.div {...rise(items.length)} className="mt-8">
              <AccountSection onClose={onClose} />
            </motion.div>
          </div>

          <motion.div
            {...rise(items.length + 1)}
            className="shrink-0 border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-12"
          >
            <MenuActions onClose={onClose} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AccountSection({ onClose }: { onClose: () => void }) {
  const { user } = useSignedInUser();
  const status = usePlusStatus();
  const saved = useSavedIds();
  const savedCount =
    saved.length > 0 ? (
      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
        {saved.length}
      </span>
    ) : null;

  return (
    <section aria-label="Your account">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {user ? "Your account" : "Your homes"}
      </p>
      <ul className="mt-2">
        {user && (
          <Row to="/account" icon={UserRound} onClose={onClose} end={<PlusChip status={status} />}>
            Account
          </Row>
        )}
        <Row to="/saved" icon={Heart} onClose={onClose} end={savedCount}>
          Saved homes
        </Row>
        {user && (
          <Row to="/claim" icon={ShieldCheck} onClose={onClose}>
            Money-back Promise
          </Row>
        )}
      </ul>
    </section>
  );
}

function Row({
  to,
  icon: Icon,
  end,
  onClose,
  children,
}: {
  to: "/account" | "/saved" | "/claim";
  icon: ComponentType<{ className?: string }>;
  end?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <li>
      <Link
        to={to}
        onClick={onClose}
        className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 text-[16px] font-medium transition-colors active:bg-muted"
      >
        <Icon className="size-5 shrink-0 text-muted-foreground" />
        <span className="flex-1">{children}</span>
        {end}
      </Link>
    </li>
  );
}

/** Bottom of the sheet: sign in or out, and the landlord link. */
function MenuActions({ onClose }: { onClose: () => void }) {
  const { user, loading } = useSignedInUser();
  const status = usePlusStatus();
  const login = useLoginLink();
  const signOut = useSignOut();
  const press = "transition-[scale] duration-150 ease-out active:scale-[0.97]";
  const noPlus = status.state === "none" || status.state === "ended";

  // Keep the space but don't flash the signed-out buttons while the session is being checked.
  if (loading) return <div className="h-[50px]" aria-busy="true" />;

  return (
    <div className="space-y-3">
      {user ? (
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            to="/landlords"
            onClick={onClose}
            className={`flex items-center justify-center gap-1.5 rounded-full border px-4 py-3 text-[15px] font-semibold ${press}`}
          >
            I&apos;m a landlord
          </Link>
          {noPlus ? (
            <Link
              to="/pricing"
              onClick={onClose}
              className={`flex items-center justify-center rounded-full bg-primary px-4 py-3 text-[15px] font-semibold text-primary-foreground ${press}`}
            >
              {status.state === "ended" ? "Renew Plus" : "Get Plus"}
            </Link>
          ) : (
            <Link
              to="/search"
              onClick={onClose}
              className={`flex items-center justify-center rounded-full bg-foreground px-4 py-3 text-[15px] font-semibold text-background ${press}`}
            >
              Find a room
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              login();
            }}
            className={`rounded-full border px-4 py-3 text-[15px] font-semibold ${press}`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              login();
            }}
            className={`rounded-full bg-foreground px-4 py-3 text-[15px] font-semibold text-background ${press}`}
          >
            Sign up
          </button>
        </div>
      )}
      <div className="flex items-center justify-between text-sm">
        {user ? (
          <button
            type="button"
            onClick={() => {
              onClose();
              signOut();
            }}
            className="-ml-1 inline-flex items-center gap-2 rounded-md px-1 py-1.5 font-medium text-muted-foreground active:text-foreground"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        ) : (
          <Link
            to="/landlords"
            onClick={onClose}
            className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-1.5 font-medium text-muted-foreground active:text-foreground"
          >
            I&apos;m a landlord <ArrowUpRight className="size-4" />
          </Link>
        )}
      </div>
    </div>
  );
}
