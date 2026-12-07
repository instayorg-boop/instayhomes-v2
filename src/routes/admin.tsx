import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import {
  LayoutDashboard,
  Home,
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
  ChevronsUpDown,
  Lock,
  Check,
  Menu as MenuIcon,
  X,
  type LucideIcon,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useAuth, whenAuthReady } from "@/lib/auth";
import { dbConfigured } from "@/lib/db/client";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { adminHead, EmptyState, focusRing } from "@/components/admin-ui";
import { Avatar } from "@/components/account-menu";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import {
  can,
  roleLabel,
  switchCurrentAdmin,
  useCurrentAdmin,
  useTeam,
  useTeamReady,
  useTrackActivity,
  type Permission,
} from "@/lib/admin-team";
import { useAdminDb, userStatus } from "@/lib/admin-users";
import { useReportsDb } from "@/lib/admin-reports";
import { isStale, useListingDb } from "@/lib/admin-listings";

export const Route = createFileRoute("/admin")({
  head: () =>
    adminHead("Admin", "Manage users, finances, listings, universities, promos and the team."),
  // Client navigation guard (the real security is requireAdmin + RLS on the server). On the
  // server the session is unknown, so SSR renders nothing until the client confirms admin.
  beforeLoad: async ({ location }) => {
    if (typeof window === "undefined") return;
    const auth = await whenAuthReady();
    if (!auth.isAdmin) throw redirect({ to: "/login", search: { from: location.pathname } });
  },
  component: AdminGate,
});

function AdminGate() {
  const auth = useAuth();
  const navigate = useNavigate();
  const denied = auth.status === "signedOut" || (auth.status === "signedIn" && !auth.isAdmin);
  useEffect(() => {
    if (denied)
      void navigate({ to: "/login", search: { from: window.location.pathname }, replace: true });
  }, [denied, navigate]);
  if (auth.status !== "signedIn" || !auth.isAdmin) return null;
  return <AdminLayout />;
}

export type NavGroup =
  "Overview" | "People" | "Money" | "Inventory" | "Trust" | "Content" | "System";
type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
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

/** The nav item a path belongs to, for the top bar's "People / Users" context. */
const navFor = (path: string) => {
  const p = path.replace(/\/$/, "") || "/admin";
  return [...adminNav]
    .sort((a, b) => b.to.length - a.to.length)
    .find((n) => (n.exact ? p === n.to : p.startsWith(n.to)));
};

function AdminLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const me = useCurrentAdmin();
  const ready = useTeamReady();
  useTrackActivity();
  const allowed = !ready || can(me, permissionFor(path));
  const current = navFor(path);
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <SidebarProvider className="admin-shell">
      <Sidebar className="border-r">
        {/* Same height and wordmark as the public header. */}
        <SidebarHeader className="h-16 justify-center px-5 py-0">
          <Link
            to="/admin"
            aria-label="Instayhomes admin home"
            className={cn("flex w-fit items-center gap-2 rounded-md", focusRing)}
          >
            <span className="font-display text-[22px] leading-none tracking-wide text-primary">
              INSTAYHOMES
            </span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
              Admin
            </span>
          </Link>
        </SidebarHeader>
        <SidebarContent className="gap-0 px-3 pb-2">
          <SidebarNav path={path} />
        </SidebarContent>
        <SidebarFooter className="border-t p-3">
          <AccountMenu />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="min-w-0">
        {/* Like the public header: white with a light blur, a round grey menu button, pill links. */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur-md md:px-6">
          <SidebarTrigger
            className={cn(
              "hidden md:inline-flex",
              "size-10 rounded-full bg-muted transition-[scale,background-color] duration-150 ease-out active:scale-95 motion-reduce:active:scale-100",
              "md:size-9 md:bg-transparent [@media(hover:hover)]:hover:bg-muted",
              focusRing,
            )}
          />
          <nav aria-label="You are here" className="flex min-w-0 items-center gap-1.5 text-[15px]">
            {current && current.group !== "Overview" && (
              <>
                <span className="hidden text-muted-foreground sm:inline">{current.group}</span>
                <span aria-hidden className="hidden text-muted-foreground/50 sm:inline">
                  /
                </span>
              </>
            )}
            <span className="truncate font-semibold text-foreground">
              {current?.label ?? "Admin"}
            </span>
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
              <span className="size-1.5 rounded-full bg-amber-500" aria-hidden />
              Sample data
            </span>
            <Link
              to="/"
              className={cn(
                "hidden items-center gap-1 rounded-full px-3 py-2 text-sm font-medium text-foreground transition-colors sm:inline-flex [@media(hover:hover)]:hover:bg-muted",
                focusRing,
              )}
            >
              View website <ArrowUpRight className="size-4" aria-hidden />
            </Link>
            {/* Phones: the public site's menu button, on the right like there. */}
            <button
              type="button"
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
              className={cn(
                "ml-1 flex size-10 items-center justify-center rounded-full bg-muted transition-[scale] duration-150 ease-out active:scale-95 motion-reduce:active:scale-100 md:hidden",
                focusRing,
              )}
            >
              <MenuIcon className="size-5" aria-hidden />
            </button>
          </div>
        </header>
        <AdminMobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} path={path} />
        <div className="mx-auto w-full max-w-[1200px] px-4 py-6 md:px-8 md:py-8">
          {allowed ? (
            <Outlet />
          ) : (
            <div className="rounded-xl border bg-card shadow-xs">
              <EmptyState
                icon={Lock}
                title={<span className="text-base">You don't have access to this page</span>}
              >
                Your role is {roleLabel[me.role]}. Ask the owner if you need it.
              </EmptyState>
            </div>
          )}
        </div>
      </SidebarInset>
      <Toaster />
    </SidebarProvider>
  );
}

/** Things waiting on someone, as a count beside the menu item (like "Saved homes" on the public site). */
function useNavCounts(): Partial<Record<string, { n: number; label: string }>> {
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

function SidebarNav({ path }: { path: string }) {
  const me = useCurrentAdmin();
  const { setOpenMobile } = useSidebar();
  const counts = useNavCounts();
  const visible = adminNav.filter((item) => can(me, item.permission));
  return (
    <nav aria-label="Admin">
      {groupOrder.map((group) => {
        const items = visible.filter((i) => i.group === group);
        if (items.length === 0) return null;
        return (
          <SidebarGroup key={group} className="px-0 py-2">
            {group !== "Overview" && (
              <SidebarGroupLabel className="h-7 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {group}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {items.map((item) => {
                  const active = item.exact
                    ? path === item.to || path === "/admin/"
                    : path.startsWith(item.to);
                  const count = counts[item.to];
                  const showCount = !!count && count.n > 0;
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        className={cn(
                          // Public nav pills: rounded-full, medium weight, grey on hover. The same
                          // weight active or not, so labels never shift width.
                          "h-11 gap-3 rounded-full px-3 text-[15px] font-medium text-foreground/75 md:h-9 md:text-[14px]",
                          "transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100",
                          // Hover tint only for real pointers, so a tap on a phone doesn't leave it stuck.
                          "hover:bg-transparent hover:text-foreground/75 active:bg-muted [@media(hover:hover)]:hover:bg-muted [@media(hover:hover)]:hover:text-foreground",
                          "data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-foreground",
                          "[@media(hover:hover)]:data-[active=true]:hover:bg-sidebar-accent data-[active=true]:active:bg-sidebar-accent",
                          "[&>svg]:size-[18px] [&>svg]:text-muted-foreground data-[active=true]:[&>svg]:text-foreground",
                        )}
                      >
                        <Link
                          to={item.to}
                          onClick={() => setOpenMobile(false)}
                          aria-current={active ? "page" : undefined}
                        >
                          <item.icon aria-hidden />
                          <span className="flex-1 truncate">{item.label}</span>
                          {showCount && (
                            <span
                              title={count.label}
                              className="rounded-full bg-background px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground ring-1 ring-inset ring-border"
                            >
                              {count.n}
                              <span className="sr-only">: {count.label}</span>
                            </span>
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        );
      })}
    </nav>
  );
}

/**
 * The public site's account menu, for the team: illustrated avatar, name and role, and a menu with
 * their details. "Sign in as" is a DEMO stand-in for signing in as someone else to try each role.
 */
function AccountMenu() {
  const me = useCurrentAdmin();
  const team = useTeam();
  const item =
    "gap-3 rounded-lg px-2.5 py-2 text-[14px] font-medium [&>svg]:size-[18px] [&>svg]:text-muted-foreground focus:[&>svg]:text-foreground";
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={`Account: ${me.name}, ${roleLabel[me.role]}`}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-full border bg-background py-1 pl-1 pr-3 text-left",
          "transition-[scale,background-color] duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100",
          "data-[state=open]:bg-muted [@media(hover:hover)]:hover:bg-muted",
          focusRing,
        )}
      >
        <Avatar name={me.name} seed={me.email} className="size-9 text-sm" />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-sm font-semibold text-foreground">{me.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{roleLabel[me.role]}</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      {/* Opens quickly and closes quicker, growing from the trigger (Radix sets the origin). */}
      <DropdownMenuContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-(--radix-dropdown-menu-trigger-width) min-w-64 rounded-2xl border-border/60 p-1.5 shadow-soft duration-150 ease-out data-[state=closed]:duration-100"
      >
        <DropdownMenuLabel className="flex items-center gap-3 px-2.5 pb-3 pt-2.5 font-normal">
          <Avatar name={me.name} seed={me.email} className="size-10 text-base" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold leading-tight">
              {me.name}
            </span>
            <span className="block truncate text-[13px] text-muted-foreground" title={me.email}>
              {me.email}
            </span>
          </span>
        </DropdownMenuLabel>
        <div className="mx-1 mb-1 flex items-center justify-between gap-2 rounded-xl bg-muted/70 px-2.5 py-2 text-[13px]">
          <span className="text-muted-foreground">Role</span>
          <span className="rounded-full bg-background px-2.5 py-1 text-xs font-semibold text-foreground shadow-xs">
            {roleLabel[me.role]}
          </span>
        </div>
        {!dbConfigured && (
          <>
            <DropdownMenuSeparator className="mx-1.5 my-1.5 bg-border/70" />
            <DropdownMenuLabel className="px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Sign in as (demo)
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup value={me.id} onValueChange={switchCurrentAdmin}>
              {team.members
                .filter((m) => m.status === "active")
                .map((m) => (
                  <DropdownMenuRadioItem
                    key={m.id}
                    value={m.id}
                    // Hide shadcn's left indicator; the tick sits on the right instead.
                    className="gap-2.5 rounded-lg py-1.5 pl-2.5 pr-2.5 text-[14px] [&>span:first-child]:hidden"
                  >
                    <Avatar name={m.name} seed={m.email} className="size-6 text-[10px]" />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium">{m.name}</span>
                      <span className="text-muted-foreground"> · {roleLabel[m.role]}</span>
                    </span>
                    {m.id === me.id && (
                      <Check className="size-4 shrink-0 text-foreground" aria-hidden />
                    )}
                  </DropdownMenuRadioItem>
                ))}
            </DropdownMenuRadioGroup>
          </>
        )}
        <DropdownMenuSeparator className="mx-1.5 my-1.5 bg-border/70" />
        <DropdownMenuItem asChild className={item}>
          <Link to="/">
            <ArrowUpRight /> View website
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ── Phones: a full-screen menu, the same as the public site's ── */

const menuEase = [0.23, 1, 0.32, 1] as const;

function AdminMobileMenu({
  open,
  onClose,
  path,
}: {
  open: boolean;
  onClose: () => void;
  path: string;
}) {
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const me = useCurrentAdmin();
  const counts = useNavCounts();
  const visible = adminNav.filter((item) => can(me, item.permission));

  // While open: no page scroll behind it, Escape closes, focus starts on the close button.
  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  // Groups rise in one after another, quickly; with reduced motion they only fade.
  const rise = (i: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 10 },
    animate: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.3, ease: menuEase, delay: 0.04 + i * 0.035 },
    },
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
          animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease: menuEase } }}
          exit={{ opacity: 0, y: reduce ? 0 : -6, transition: { duration: 0.15, ease: menuEase } }}
        >
          <div className="flex h-16 shrink-0 items-center justify-between px-4">
            <Link
              to="/admin"
              onClick={onClose}
              className={cn("flex items-center gap-2 rounded-md", focusRing)}
            >
              <span className="font-display text-[22px] leading-none tracking-wide text-primary">
                INSTAYHOMES
              </span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                Admin
              </span>
            </Link>
            {/* Exactly where the menu button was, so opening and closing is one spot. */}
            <button
              ref={closeRef}
              type="button"
              aria-label="Close menu"
              onClick={onClose}
              className={cn(
                "flex size-10 items-center justify-center rounded-full bg-muted transition-[scale] duration-150 ease-out active:scale-95",
                focusRing,
              )}
            >
              <X className="size-5" />
            </button>
          </div>

          <nav aria-label="Admin" className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-4">
            {groupOrder.map((group, gi) => {
              const items = visible.filter((i) => i.group === group);
              if (items.length === 0) return null;
              return (
                <motion.section key={group} {...rise(gi)} className="mb-5">
                  {group !== "Overview" && (
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {group}
                    </p>
                  )}
                  <ul>
                    {items.map((item) => {
                      const here = item.exact
                        ? path === item.to || path === "/admin/"
                        : path.startsWith(item.to);
                      const count = counts[item.to];
                      return (
                        <li key={item.to}>
                          <Link
                            to={item.to}
                            onClick={onClose}
                            aria-current={here ? "page" : undefined}
                            className={cn(
                              "flex items-center justify-between gap-3 rounded-sm py-2 text-[24px] font-medium leading-tight tracking-[-0.04em] transition-colors active:text-primary",
                              here && "text-primary",
                              focusRing,
                            )}
                          >
                            {item.label}
                            {count && count.n > 0 && (
                              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tracking-normal tabular-nums text-muted-foreground">
                                {count.n}
                                <span className="sr-only">: {count.label}</span>
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </motion.section>
              );
            })}
          </nav>

          <motion.div
            {...rise(groupOrder.length)}
            className="flex shrink-0 items-center gap-3 border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4"
          >
            <Avatar name={me.name} seed={me.email} className="size-10 text-sm" />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[15px] font-semibold">{me.name}</span>
              <span className="block truncate text-[13px] text-muted-foreground">
                {roleLabel[me.role]}
              </span>
            </span>
            <Link
              to="/"
              onClick={onClose}
              className={cn(
                "inline-flex h-11 items-center gap-1 rounded-full bg-muted px-4 text-sm font-semibold transition-[scale] duration-150 ease-out active:scale-[0.97]",
                focusRing,
              )}
            >
              View website <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
