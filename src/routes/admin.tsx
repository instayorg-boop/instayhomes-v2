import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { IconContext } from "@phosphor-icons/react";
import {
  LayoutDashboard,
  Home,
  Phone,
  Ticket,
  Users,
  PenLine,
  ArrowUpRight,
  Wallet,
  KeyRound,
  GraduationCap,
  Megaphone,
  Flag,
  ShieldCheck,
  History,
  ChevronDown,
  ChevronsUpDown,
  Lock,
  Menu as MenuIcon,
  X,
  type AdminIcon,
} from "@/components/admin-icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useAuth, whenAuthReady } from "@/lib/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { adminHead, buttonCls, cardCls, EmptyState, focusRing } from "@/components/admin-ui";
import { Avatar } from "@/components/account-menu";
import { Brand } from "@/components/brand";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import { Loader2 } from "@/components/icons";
import {
  can,
  roleLabel,
  useCurrentAdmin,
  useTeamLoadState,
  useTrackActivity,
  type Permission,
} from "@/lib/admin-team";
import { useAdminDb, userStatus } from "@/lib/admin-users";
import { useReportsDb } from "@/lib/admin-reports";
import { isStale, useListingDb } from "@/lib/admin-listings";

export const Route = createFileRoute("/admin")({
  head: () => ({
    ...adminHead("Admin", "Manage users, finances, listings, universities, promos and the team."),
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Poppins:wght@400;500&display=swap",
      },
    ],
  }),
  // Client navigation guard (the real security is requireAdmin + RLS on the server). On the
  // server the session is unknown, so SSR shows only the branded loading state until admin is confirmed.
  beforeLoad: async ({ location }) => {
    if (typeof window === "undefined") return;
    const auth = await whenAuthReady();
    if (!auth.isAdmin) throw redirect({ to: "/login", search: { from: location.pathname } });
  },
  component: AdminGate,
});

function AdminGate() {
  const auth = useAuth();
  const team = useTeamLoadState();
  const navigate = useNavigate();
  const denied = auth.status === "signedOut" || (auth.status === "signedIn" && !auth.isAdmin);
  useEffect(() => {
    if (denied)
      void navigate({ to: "/login", search: { from: window.location.pathname }, replace: true });
  }, [denied, navigate]);
  if (auth.status === "loading") return <AdminLoading />;
  if (!auth.isAdmin) return null;
  if (team.status === "loading") return <AdminLoading />;
  if (team.status === "error") return <AdminLoadError onRetry={team.retry} />;
  return <AdminLayout />;
}

function AdminLoading() {
  return (
    <main
      className="grid min-h-dvh place-items-center bg-page"
      role="status"
      aria-busy="true"
      aria-label="Loading admin workspace"
    >
      <span className="flex flex-col items-center gap-2">
        <Brand size="large" />
        <Loader2
          className="size-4 animate-spin text-primary motion-reduce:animate-none"
          aria-hidden="true"
        />
      </span>
    </main>
  );
}

function AdminLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-page p-6">
      <div role="alert" className="flex flex-col items-center gap-4 text-center">
        <Brand />
        <div>
          <p className="font-semibold">Couldn't load your admin workspace.</p>
          <p className="mt-1 text-sm text-muted-foreground">Check your connection and try again.</p>
        </div>
        <button type="button" onClick={onRetry} className={buttonCls("outline", "sm")}>
          Try again
        </button>
      </div>
    </main>
  );
}

export type NavGroup =
  "Overview" | "People" | "Money" | "Inventory" | "Trust" | "Content" | "System";
type NavItem = {
  to: string;
  label: string;
  icon: AdminIcon;
  permission: Permission;
  group: NavGroup;
  exact?: boolean;
};
export const adminNav: NavItem[] = [
  {
    to: "/admin",
    label: "Overview",
    icon: LayoutDashboard,
    permission: "overview",
    group: "Overview",
    exact: true,
  },
  {
    to: "/admin/launch-signups",
    label: "Launch sign-ups",
    icon: Phone,
    permission: "users.view",
    group: "People",
  },
  { to: "/admin/users", label: "Users", icon: Users, permission: "users.view", group: "People" },
  { to: "/admin/team", label: "Team", icon: ShieldCheck, permission: "team", group: "People" },
  {
    to: "/admin/finance",
    label: "Finance",
    icon: Wallet,
    permission: "finance.revenue",
    group: "Money",
  },
  {
    to: "/admin/promos",
    label: "Promos & partners",
    icon: Ticket,
    permission: "promos",
    group: "Money",
  },
  {
    to: "/admin/traffic",
    label: "Traffic sources",
    icon: Megaphone,
    permission: "traffic",
    group: "Money",
  },
  {
    to: "/admin/listings",
    label: "Listings",
    icon: Home,
    permission: "listings",
    group: "Inventory",
  },
  {
    to: "/admin/landlords",
    label: "Landlords",
    icon: KeyRound,
    permission: "landlords",
    group: "Inventory",
  },
  {
    to: "/admin/universities",
    label: "Universities",
    icon: GraduationCap,
    permission: "universities",
    group: "Inventory",
  },
  { to: "/admin/reports", label: "Reports", icon: Flag, permission: "reports", group: "Trust" },
  { to: "/admin/blog", label: "Blog posts", icon: PenLine, permission: "blog", group: "Content" },
  {
    to: "/admin/activity",
    label: "Activity log",
    icon: History,
    permission: "activity",
    group: "System",
  },
];
const groupOrder: NavGroup[] = [
  "Overview",
  "People",
  "Money",
  "Inventory",
  "Trust",
  "Content",
  "System",
];

/** Which permission a page needs. Finance pages below the summary have their own checks. */
const permissionFor = (path: string): Permission => {
  const p = path.replace(/\/$/, "") || "/admin";
  if (p.startsWith("/admin/finance/expenses")) return "finance.expenses";
  const match = [...adminNav]
    .filter((n) => !n.exact)
    .sort((a, b) => b.to.length - a.to.length)
    .find((n) => p.startsWith(n.to));
  return match?.permission ?? "overview";
};

const isHere = (item: NavItem, path: string) =>
  item.exact ? path === item.to || path === "/admin/" : path.startsWith(item.to);

/** Groups with more than one page become a collapsible row; the rest are plain rows. */
const groupIcon: Partial<Record<NavGroup, AdminIcon>> = {
  People: Users,
  Money: Wallet,
  Inventory: Home,
};

type Counts = Partial<Record<string, { n: number; label: string }>>;

function AdminLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const me = useCurrentAdmin();
  useTrackActivity();
  const allowed = can(me, permissionFor(path));
  const [menuOpen, setMenuOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  // The panel scrolls, not the window, so a new page starts at the top by hand.
  useEffect(() => {
    if (main.current) main.current.scrollTop = 0;
  }, [path]);
  return (
    <IconContext.Provider value={{ weight: "duotone" }}>
      <div className="admin-shell flex h-dvh overflow-hidden bg-page text-foreground">
        <aside className="hidden w-[232px] shrink-0 flex-col lg:flex">
          <SidebarBody path={path} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col lg:py-2 lg:pr-2">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background lg:rounded-2xl lg:border">
            <header className="flex h-12 shrink-0 items-center gap-2 border-b px-2 lg:hidden">
              <button
                type="button"
                aria-label="Open menu"
                aria-haspopup="dialog"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
                className={cn(
                  "flex size-9 items-center justify-center rounded-full text-muted-foreground transition-[scale,background-color] duration-150 hover:bg-subtle active:scale-[0.97]",
                  focusRing,
                )}
              >
                <MenuIcon className="size-5" aria-hidden />
              </button>
              <BrandLink />
            </header>
            <main
              ref={main}
              className="min-h-0 flex-1 overflow-y-auto overflow-x-clip overscroll-contain"
            >
              <div className="mx-auto w-full max-w-[1152px] p-4 sm:p-6">
                {allowed ? (
                  <Outlet />
                ) : (
                  <div className={cardCls}>
                    <EmptyState icon={Lock} title="You don't have access to this page">
                      Your role is {roleLabel[me.role]}. Ask the owner if you need it.
                    </EmptyState>
                  </div>
                )}
              </div>
            </main>
          </div>
        </div>
        <MobileDrawer open={menuOpen} onOpenChange={setMenuOpen} path={path} />
        <Toaster position="bottom-right" duration={5000} />
      </div>
    </IconContext.Provider>
  );
}

function BrandLink({ onClick }: { onClick?: (() => void) | undefined }) {
  return (
    <Link
      to="/admin"
      onClick={onClick}
      aria-label="Instay Homes admin home"
      className={cn("flex h-10 w-fit shrink-0 items-center rounded-lg px-1", focusRing)}
    >
      <Brand />
    </Link>
  );
}

function SidebarBody({
  path,
  onNavigate,
}: {
  path: string;
  onNavigate?: (() => void) | undefined;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-3">
      <BrandLink onClick={onNavigate} />
      <SidebarNav path={path} onNavigate={onNavigate} />
      <div className="border-t pt-3">
        <AccountMenu />
      </div>
    </div>
  );
}

/** Phones and tablets: the same sidebar as a drawer from the left. */
function MobileDrawer({
  open,
  onOpenChange,
  path,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  path: string;
}) {
  const anim =
    "duration-300 ease-drawer data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:duration-200";
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={cn(
            "fixed inset-0 z-50 bg-black/40 data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 lg:hidden",
            anim,
          )}
        />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex w-[272px] max-w-[85vw] flex-col border-r bg-page shadow-xl outline-none lg:hidden",
            "data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left motion-reduce:data-[state=closed]:slide-out-to-left-0 motion-reduce:data-[state=open]:slide-in-from-left-0",
            anim,
          )}
        >
          <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>
          <DialogPrimitive.Close
            aria-label="Close menu"
            className={cn(
              "absolute right-3 top-3 flex size-9 items-center justify-center rounded-full text-muted-foreground transition-[scale,background-color] duration-150 hover:bg-subtle active:scale-[0.97]",
              focusRing,
            )}
          >
            <X className="size-4" aria-hidden />
          </DialogPrimitive.Close>
          <SidebarBody path={path} onNavigate={() => onOpenChange(false)} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Things waiting on someone, as a count beside the menu item. */
function useNavCounts(): Counts {
  const users = useAdminDb();
  const reports = useReportsDb();
  const listings = useListingDb();
  const failed = users.users.filter(
    (u) => userStatus(users, u.id).kind === "payment-failed",
  ).length;
  const open = reports.reports.filter((r) => r.status === "open").length;
  const stale = listings.listings.filter((l) => l.status === "live" && isStale(l)).length;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return {
    "/admin/users": { n: failed, label: plural(failed, "payment failed", "payments failed") },
    "/admin/reports": { n: open, label: plural(open, "open report", "open reports") },
    "/admin/listings": {
      n: stale,
      label: `${plural(stale, "listing", "listings")} not updated for 30+ days`,
    },
  };
}

const navRow = cn(
  "flex h-9 w-full shrink-0 items-center gap-2.5 rounded-lg px-3.5 text-left text-sm font-medium",
  "transition-[background-color,color,scale] duration-150 active:scale-[0.98]",
  focusRing,
);
const navIdle = "text-soft hover:bg-subtle hover:text-foreground";

function Count({ count }: { count: Counts[string] }) {
  if (!count || count.n === 0) return null;
  return (
    <span
      title={count.label}
      className="rounded-full border bg-background px-1.5 text-xs font-medium leading-[18px] tabular-nums text-muted-foreground"
    >
      {count.n}
      <span className="sr-only">: {count.label}</span>
    </span>
  );
}

function SidebarNav({ path, onNavigate }: { path: string; onNavigate?: (() => void) | undefined }) {
  const me = useCurrentAdmin();
  const counts = useNavCounts();
  const visible = adminNav.filter((item) => can(me, item.permission));
  return (
    <nav aria-label="Admin" className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
      {groupOrder.map((group) => {
        const items = visible.filter((i) => i.group === group);
        const icon = groupIcon[group];
        if (items.length === 0) return null;
        if (icon) {
          return (
            <NavSection
              key={group}
              label={group}
              icon={icon}
              items={items}
              path={path}
              counts={counts}
              onNavigate={onNavigate}
            />
          );
        }
        return items.map((item) => {
          const here = isHere(item, path);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              aria-current={here ? "page" : undefined}
              className={cn(navRow, here ? "bg-selected font-semibold text-primary" : navIdle)}
            >
              <item.icon className="size-5 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              <Count count={counts[item.to]} />
            </Link>
          );
        });
      })}
    </nav>
  );
}

function NavSection({
  label,
  icon: Glyph,
  items,
  path,
  counts,
  onNavigate,
}: {
  label: string;
  icon: AdminIcon;
  items: NavItem[];
  path: string;
  counts: Counts;
  onNavigate?: (() => void) | undefined;
}) {
  const reduce = useReducedMotion();
  const holdsPage = items.some((i) => isHere(i, path));
  const [open, setOpen] = useState(holdsPage);
  // Opens by itself when you arrive on one of its pages.
  useEffect(() => {
    if (holdsPage) setOpen(true);
  }, [holdsPage]);
  const waiting = items.reduce((t, i) => t + (counts[i.to]?.n ?? 0), 0);
  const waitingLabel = items
    .map((i) => counts[i.to])
    .filter((c) => c && c.n > 0)
    .map((c) => c!.label)
    .join(", ");
  return (
    <div className="shrink-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          navRow,
          !open && holdsPage ? "bg-selected font-semibold text-primary" : navIdle,
        )}
      >
        <Glyph className="size-5 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {!open && <Count count={{ n: waiting, label: waitingLabel }} />}
        <ChevronDown
          className={cn("size-4 shrink-0 transition-transform duration-200", !open && "-rotate-90")}
          aria-hidden
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: reduce ? "auto" : 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: reduce ? "auto" : 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden"
          >
            <ul className="relative flex flex-col gap-0.5 pt-0.5">
              <span aria-hidden className="absolute inset-y-0 left-[23.5px] w-px bg-border" />
              {items.map((item) => {
                const here = isHere(item, path);
                return (
                  <li key={item.to} className="relative">
                    <Link
                      to={item.to}
                      onClick={onNavigate}
                      aria-current={here ? "page" : undefined}
                      className={cn(
                        navRow,
                        "pl-11",
                        here
                          ? "bg-selected font-semibold text-foreground"
                          : "text-muted-foreground hover:bg-subtle hover:text-foreground",
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      <Count count={counts[item.to]} />
                    </Link>
                    {here && (
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-y-2 left-[22.5px] w-[3px] rounded-full bg-primary"
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The signed-in team member, with their role and the way back to the website. */
function AccountMenu() {
  const me = useCurrentAdmin();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={`Account: ${me.name}, ${roleLabel[me.role]}`}
        className={cn(
          navRow,
          "h-10 px-1.5 data-[state=open]:bg-subtle hover:bg-subtle",
          "text-muted-foreground",
        )}
      >
        <Avatar name={me.name} seed={me.email} className="size-7 text-xs" />
        <span className="min-w-0 flex-1 truncate text-[13px] font-normal">{me.email}</span>
        <ChevronsUpDown className="size-4 shrink-0" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        sideOffset={6}
        className="w-(--radix-dropdown-menu-trigger-width) min-w-52"
      >
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate font-medium">{me.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{roleLabel[me.role]}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border" />
        <DropdownMenuItem asChild>
          <Link to="/">
            <ArrowUpRight /> View website
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
