// The signed-in corner of every header: avatar, Plus status and the account links.
// Signed out, it's "Log in" and "Sign up".
import { Link, useNavigate } from "@tanstack/react-router";
import { Heart, LogOut, ShieldCheck, UserRound } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSavedIds } from "@/lib/activity";
import { setPlusUser, shortDate, usePlusStatus, usePlusUser, type PlusStatus } from "@/lib/plus";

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
  return () => {
    setPlusUser(null);
    if (window.location.pathname === "/account" || window.location.pathname === "/claim") void navigate({ to: "/" });
  };
}

function useLoginLink() {
  const navigate = useNavigate();
  return () => void navigate({ to: "/login", search: { from: window.location.pathname + window.location.search } });
}

export function Avatar({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-foreground font-bold text-background ${className}`}>
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/** Desktop header corner. `light` is for the photo header on the home page. */
export function AccountMenu({ tone = "default" }: { tone?: "default" | "light" }) {
  const user = usePlusUser();
  const status = usePlusStatus();
  const saved = useSavedIds();
  const signOut = useSignOut();
  const login = useLoginLink();
  const hover = tone === "light" ? "hover:bg-white/15" : "hover:bg-muted";
  // The home page header has no menu button on tablets, so the account shows from md there.
  const show = tone === "light" ? "md:block" : "lg:block";
  const showFlex = tone === "light" ? "md:flex" : "lg:flex";

  if (!user) {
    return (
      <>
        <button type="button" onClick={login} className={`hidden rounded-full px-3 py-2 ${show} ${hover}`}>
          Log in
        </button>
        {tone === "default" && (
          <button type="button" onClick={login} className={`hidden rounded-full px-3 py-2 ${show} ${hover}`}>
            Sign up
          </button>
        )}
      </>
    );
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={`Account: ${user.name}, ${plusLine(status)}`}
        className={`hidden items-center gap-2 rounded-full py-1 pl-1 pr-3 outline-none ${showFlex} ${hover} ${tone === "light" ? "bg-black/30 backdrop-blur-sm" : "border"}`}
      >
        <span className="relative">
          <Avatar name={user.name} className={`size-8 text-sm ${tone === "light" ? "bg-white text-foreground" : ""}`} />
          {status.state !== "none" && (
            <span className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 ${tone === "light" ? "border-black/40" : "border-background"} ${dotColour[status.state]}`} />
          )}
        </span>
        <span className="text-sm font-semibold">{user.name.split(" ")[0]}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 rounded-xl p-1.5">
        <DropdownMenuLabel className="px-2.5 py-2">
          <span className="block truncate text-sm font-bold">{user.name}</span>
          <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
          <PlusChip status={status} className="mt-2" />
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="rounded-lg px-2.5 py-2">
          <Link to="/account"><UserRound className="size-4" /> Account</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="rounded-lg px-2.5 py-2">
          <Link to="/saved">
            <Heart className="size-4" /> Saved homes
            {saved.length > 0 && <span className="ml-auto text-xs text-muted-foreground">{saved.length}</span>}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="rounded-lg px-2.5 py-2">
          <Link to="/claim"><ShieldCheck className="size-4" /> Money-back Promise</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut} className="rounded-lg px-2.5 py-2">
          <LogOut className="size-4" /> Sign out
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
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${tone} ${className}`}>
      {status.state !== "none" && <span className={`size-1.5 rounded-full ${dotColour[status.state]}`} />}
      {plusLine(status)}
    </span>
  );
}

/** The account part of the slide-out menu (phones, and the menu button on desktop). */
export function MenuAccount({ onNavigate }: { onNavigate: () => void }) {
  const user = usePlusUser();
  const status = usePlusStatus();
  const saved = useSavedIds();
  const signOut = useSignOut();
  const login = useLoginLink();
  const row = "flex items-center gap-3 rounded-md px-3 py-3 hover:bg-muted";

  if (!user) {
    return (
      <>
        <button type="button" onClick={() => { onNavigate(); login(); }} className={`${row} text-left`}>Log in</button>
        <button type="button" onClick={() => { onNavigate(); login(); }} className={`${row} text-left`}>Sign up</button>
        <Link to="/saved" onClick={onNavigate} className={row}>
          Saved homes {saved.length > 0 && <span className="ml-auto text-sm text-muted-foreground">{saved.length}</span>}
        </Link>
      </>
    );
  }

  return (
    <>
      <Link to="/account" onClick={onNavigate} className="mb-2 flex items-center gap-3 rounded-xl bg-muted p-3">
        <Avatar name={user.name} className="size-11 text-base" />
        <span className="min-w-0">
          <span className="block truncate font-bold">{user.name}</span>
          <PlusChip status={status} className="mt-1" />
        </span>
      </Link>
      <Link to="/account" onClick={onNavigate} className={row}>Account</Link>
      <Link to="/saved" onClick={onNavigate} className={row}>
        Saved homes {saved.length > 0 && <span className="ml-auto text-sm text-muted-foreground">{saved.length}</span>}
      </Link>
      <Link to="/claim" onClick={onNavigate} className={row}>Money-back Promise</Link>
      <button type="button" onClick={() => { onNavigate(); signOut(); }} className={`${row} text-left`}>Sign out</button>
    </>
  );
}

