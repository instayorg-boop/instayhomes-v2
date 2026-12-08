// The signed-in corner of every header: avatar, Plus status and the account links.
// Signed out, it's "Log in" and "Sign up".
import { Link, useNavigate } from "@tanstack/react-router";
import { createAvatar } from "@dicebear/core";
import { notionists } from "@dicebear/collection";
import { Heart, LayoutDashboard, LogOut, ShieldCheck, UserRound } from "@/components/icons";
import { useMemo } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSavedIds } from "@/lib/activity";
import { useCapture } from "@/lib/analytics";
import { signOut as authSignOut, useAuth } from "@/lib/auth";
import { firstName, shortDate, usePlusStatus, useSignedInUser, type PlusStatus } from "@/lib/plus";

/** "Plus · 12 days left", "Plus ends in 2 days", "Plus ended 28 Nov", "No Plus yet". */
export function plusLine(status: PlusStatus) {
  if (status.state === "none") return "No Plus yet";
  if (status.state === "ended") return `Plus ended ${shortDate(status.endsAt)}`;
  const days = `${status.daysLeft} ${status.daysLeft === 1 ? "day" : "days"}`;
  return status.state === "ending" ? `Plus ends in ${days}` : `Plus · ${days} left`;
}

const dotColour: Record<PlusStatus["state"], string> = {
  none: "",
  active: "bg-emerald-500",
  ending: "bg-amber-500",
  ended: "bg-muted-foreground",
};

export function useSignOut() {
  const navigate = useNavigate();
  const capture = useCapture();
  return () => {
    // Before the sign-out, while the event is still attributed to the signed-in user.
    capture("user_logged_out");
    void authSignOut().then(() => {
      if (window.location.pathname === "/account" || window.location.pathname === "/claim")
        void navigate({ to: "/" });
    });
  };
}

export function useLoginLink() {
  const navigate = useNavigate();
  return () =>
    void navigate({
      to: "/login",
      search: { from: window.location.pathname + window.location.search },
    });
}

/**
 * Each person's own illustrated avatar (DiceBear "Notionists"), drawn in the browser from their
 * email: the same email always gives the same picture, and nothing is sent to another service.
 * Without a seed it falls back to the first letter of the name.
 */
export function Avatar({
  name,
  seed,
  className = "",
}: {
  name: string;
  seed?: string;
  className?: string;
}) {
  const src = useMemo(
    () =>
      seed
        ? createAvatar(notionists, {
            seed: seed.trim().toLowerCase(),
            backgroundColor: ["ffd5dc", "ffdfbf", "c0aede", "d1d4f9", "b6e3f4", "c1f0dc"],
            backgroundType: ["solid"],
          }).toDataUri()
        : null,
    [seed],
  );
  if (src) {
    return (
      <span className={`flex shrink-0 overflow-hidden rounded-full bg-muted ${className}`}>
        <img src={src} alt="" className="size-full" draggable={false} />
      </span>
    );
  }
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-foreground font-semibold text-background ${className}`}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/** Desktop header corner. `light` is for the photo header on the home page. */
export function AccountMenu({ tone = "default" }: { tone?: "default" | "light" }) {
  const { user, loading } = useSignedInUser();
  const status = usePlusStatus();
  const saved = useSavedIds();
  const signOut = useSignOut();
  const login = useLoginLink();
  const { isAdmin } = useAuth();
  const hover = tone === "light" ? "hover:bg-white/15" : "hover:bg-muted";
  // The home page header has no menu button on tablets, so the account shows from md there.
  const showFlex = tone === "light" ? "md:flex" : "lg:flex";

  // Don't flash the signed-out buttons while the session is still being checked.
  if (loading) return null;

  if (!user) {
    return (
      <>
        <button
          type="button"
          onClick={login}
          className={`hidden h-9 items-center whitespace-nowrap rounded-lg px-3 ${showFlex} ${hover}`}
        >
          Log in
        </button>
        {tone === "default" && (
          <button
            type="button"
            onClick={login}
            className={`hidden h-9 items-center whitespace-nowrap rounded-lg px-3 ${showFlex} ${hover}`}
          >
            Sign up
          </button>
        )}
      </>
    );
  }

  const item =
    "gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium [&>svg]:size-4 [&>svg]:text-muted-foreground focus:[&>svg]:text-foreground";
  const noPlus = status.state === "none" || status.state === "ended";

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={`Account: ${user.name}, ${plusLine(status)}`}
        className={`hidden items-center gap-2 rounded-full py-1 pl-1 pr-3 outline-none transition-[scale,background-color] duration-150 ease-out focus-visible:ring-2 active:scale-[0.97] ${showFlex} ${hover} ${
          tone === "light"
            ? "bg-black/30 backdrop-blur-sm focus-visible:ring-white data-[state=open]:bg-black/45"
            : "border focus-visible:ring-foreground data-[state=open]:bg-muted"
        }`}
      >
        <span className="relative">
          <Avatar
            name={user.name}
            seed={user.email}
            className={`size-8 text-sm ${tone === "light" ? "ring-2 ring-white/70" : ""}`}
          />
          {status.state !== "none" && (
            <span
              className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 ${tone === "light" ? "border-black/40" : "border-background"} ${dotColour[status.state]}`}
            />
          )}
        </span>
        <span className="max-w-28 truncate text-sm font-semibold">{firstName(user)}</span>
      </DropdownMenuTrigger>
      {/* Opens quickly and closes quicker, growing from the avatar (Radix sets the origin). */}
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-72 rounded-xl p-1 shadow-lg duration-150 ease-out data-[state=closed]:duration-100"
      >
        <DropdownMenuLabel className="flex items-center gap-3 px-2.5 pb-3 pt-2.5 font-normal">
          <Avatar name={user.name} seed={user.email} className="size-10 text-base" />
          <span className="min-w-0 flex-1">
            <span
              className="block truncate text-[15px] font-semibold leading-tight"
              title={user.name}
            >
              {user.name.trim() || "Your account"}
            </span>
            <span className="block truncate text-[13px] text-muted-foreground" title={user.email}>
              {user.email}
            </span>
          </span>
        </DropdownMenuLabel>
        {/* The Plus state, with the way to get (or renew) it right there. */}
        <div className="mx-1 mb-1 flex items-center justify-between gap-2 rounded-xl bg-muted/70 py-2 pl-2 pr-1.5">
          <PlusChip status={status} />
          {noPlus && (
            <DropdownMenuItem
              asChild
              className="rounded-lg bg-background px-2.5 py-1.5 text-[13px] font-semibold shadow-xs focus:bg-background focus:text-primary"
            >
              <Link to="/pricing">{status.state === "ended" ? "Renew" : "Get Plus"}</Link>
            </DropdownMenuItem>
          )}
        </div>
        <DropdownMenuSeparator className="mx-1.5 my-1.5 bg-border/70" />
        {isAdmin && (
          <DropdownMenuItem asChild className={item}>
            <Link to="/admin">
              <LayoutDashboard /> Admin dashboard
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild className={item}>
          <Link to="/account">
            <UserRound /> Account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={item}>
          <Link to="/saved">
            <Heart /> Saved homes
            {saved.length > 0 && (
              <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
                {saved.length}
              </span>
            )}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={item}>
          <Link to="/claim">
            <ShieldCheck /> Money-back Promise
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="mx-1.5 my-1.5 bg-border/70" />
        <DropdownMenuItem
          onSelect={signOut}
          className={`${item} text-muted-foreground focus:text-foreground`}
        >
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Small pill with the Plus state, linking to renew when it has ended or is about to. */
export function PlusChip({ status, className = "" }: { status: PlusStatus; className?: string }) {
  const tone =
    status.state === "active"
      ? "bg-emerald-600/10 text-emerald-700"
      : status.state === "ending"
        ? "bg-amber-500/15 text-amber-800"
        : "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${tone} ${className}`}
    >
      {status.state !== "none" && (
        <span className={`size-1.5 shrink-0 rounded-full ${dotColour[status.state]}`} />
      )}
      {plusLine(status)}
    </span>
  );
}
