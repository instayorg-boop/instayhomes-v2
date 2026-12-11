// The phone menu: a drawer from the left with the page links, the account below them, and the main
// actions pinned to the bottom, where thumbs are.
import { Link, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  Heart,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  UserRound,
  X,
} from "@/components/icons";
import { useEffect, useRef, type ComponentType, type ReactNode } from "react";
import { Brand } from "@/components/brand";
import { button } from "@/components/calm-ui";
import { PlusChip, useLoginLink, useSignOut } from "@/components/account-menu";
import { useSavedIds } from "@/lib/activity";
import { useAuth } from "@/lib/auth";
import { usePlusStatus, useSignedInUser } from "@/lib/plus";

const ease = [0.32, 0.72, 0, 1] as const;
const pagePaths: Record<string, string> = {
  Pricing: "/pricing",
  Blog: "/blog",
  Help: "/help",
  About: "/about",
};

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

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <motion.div
            aria-hidden
            onClick={onClose}
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.2 } }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="absolute inset-y-0 left-0 flex w-[min(300px,85vw)] flex-col border-r bg-page text-foreground shadow-xl"
            initial={reduce ? { opacity: 0 } : { x: "-100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0, transition: { duration: 0.3, ease } }}
            exit={reduce ? { opacity: 0 } : { x: "-100%", transition: { duration: 0.2, ease } }}
          >
            <div className="flex h-14 shrink-0 items-center justify-between px-3">
              <Link to="/" onClick={onClose} className="rounded-lg px-1">
                <Brand />
              </Link>
              <button
                ref={closeRef}
                type="button"
                aria-label="Close menu"
                onClick={onClose}
                className={button.icon}
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-3">
              <nav aria-label="Menu navigation">
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const here =
                      pagePaths[item] !== undefined && pathname.startsWith(pagePaths[item]);
                    return (
                      <li key={item}>
                        <a
                          href={
                            item === "How it works" ? "/#how-it-works" : (pagePaths[item] ?? "/")
                          }
                          aria-current={here ? "page" : undefined}
                          onClick={(event) => onNavigate(event, item)}
                          className={`flex h-9 items-center rounded-lg px-3.5 font-medium transition-[scale,background-color] duration-150 active:scale-[0.98] ${
                            here
                              ? "bg-selected font-semibold text-primary"
                              : "text-soft hover:bg-muted"
                          }`}
                        >
                          {item}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </nav>
              <AccountSection onClose={onClose} />
            </div>

            <div className="shrink-0 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <MenuActions onClose={onClose} />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function AccountSection({ onClose }: { onClose: () => void }) {
  const { user } = useSignedInUser();
  const status = usePlusStatus();
  const saved = useSavedIds();
  const { isAdmin } = useAuth();
  const savedCount =
    saved.length > 0 ? (
      <span className="rounded-full bg-muted px-2 text-xs tabular-nums text-muted-foreground">
        {saved.length}
      </span>
    ) : null;

  return (
    <section aria-label="Your account">
      <p className="px-3.5 text-xs font-medium text-muted-foreground">
        {user ? "Your account" : "Your homes"}
      </p>
      <ul className="mt-1 space-y-0.5">
        {isAdmin && (
          <Row to="/admin" icon={LayoutDashboard} onClose={onClose}>
            Admin dashboard
          </Row>
        )}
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
  to: "/admin" | "/account" | "/saved" | "/claim";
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
        className="flex h-9 items-center gap-2.5 rounded-lg px-3.5 font-medium text-soft transition-[scale,background-color] duration-150 hover:bg-muted active:scale-[0.98]"
      >
        <Icon className="size-5 shrink-0" />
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
  const noPlus = status.state === "none" || status.state === "ended";

  // Keep the space but don't flash the signed-out buttons while the session is being checked.
  if (loading) return <div className="h-9" aria-busy="true" />;

  return (
    <div className="space-y-3">
      {user ? (
        <div className="grid grid-cols-2 gap-2">
          <Link to="/landlords" onClick={onClose} className={button.outline}>
            I&apos;m a landlord
          </Link>
          {noPlus ? (
            <Link to="/pricing" onClick={onClose} className={button.primary}>
              {status.state === "ended" ? "Renew Plus" : "Get Plus"}
            </Link>
          ) : (
            <Link to="/search" onClick={onClose} className={button.primary}>
              Find a room
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              login();
            }}
            className={button.outline}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              login("signup");
            }}
            className={button.primary}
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
