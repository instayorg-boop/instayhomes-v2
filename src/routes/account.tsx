import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ChevronDown,
  ChevronRight,
  GraduationCap,
  Heart,
  LifeBuoy,
  LogIn,
  LogOut,
  Pencil,
  UserRound,
  Plus,
  ReceiptText,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Avatar, PlusChip, useSignOut } from "@/components/account-menu";
import { EditProfileDialog } from "@/components/edit-profile";
import { ClaimCard } from "@/components/claim-status";
import { PlusStatusCard, RenewButton } from "@/components/plus-status";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { MessagedLandlords, useMessagedRows } from "@/components/welcome-back";
import {
  setClaimStatus,
  useClaims,
  useContacted,
  useSavedIds,
  type ClaimStatus,
} from "@/lib/activity";
import {
  firstName as firstNameOf,
  forgetMomoNumber,
  rememberedMomoNumber,
  setPlus,
  setPlusDaysLeft,
  shortDate,
  usePlusStatus,
  useSignedInUser,
} from "@/lib/plus";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Your account | Instayhomes" },
      {
        name: "description",
        content: "Manage your Instayhomes account, access plan and saved homes.",
      },
      { property: "og:title", content: "Your account | Instayhomes" },
      {
        property: "og:description",
        content: "Manage your Instayhomes account, access plan and saved homes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

const press =
  "transition-[scale,background-color,border-color,color] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.97]";
// Rows inside the "More" list: colour only (no scale), with an inset focus state.
const rowPress =
  "transition-colors duration-150 ease-out outline-none hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

function AccountPage() {
  const { user, loading } = useSignedInUser();
  const status = usePlusStatus();
  const claims = useClaims();
  const contacted = useContacted();
  const messaged = useMessagedRows(contacted).length;
  const saved = useSavedIds();
  const signOut = useSignOut();
  const [momo, setMomo] = useState("");
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  useEffect(() => setMomo(rememberedMomoNumber()), []);

  // Don't flash the "log in" prompt while the session is still being checked.
  if (loading) {
    return (
      <div className="min-h-svh bg-background text-foreground">
        <SiteHeader />
        <main className="min-h-[60svh]" aria-busy="true" aria-label="Loading your account" />
        <SiteFooter />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-svh bg-background text-foreground">
        <SiteHeader />
        <main className="mx-auto flex min-h-[60svh] max-w-md flex-col items-center justify-center px-5 py-16 text-center">
          <h1 className="text-[30px] font-medium leading-[1.02] tracking-[-0.05em] text-balance">
            Log in to see your account
          </h1>
          <p className="mt-2 text-[15px] text-pretty text-muted-foreground">
            Your Plus, receipts, saved homes and money-back requests are all here.
          </p>
          <Link
            to="/login"
            search={{ from: "/account" }}
            className={`mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground ${press}`}
          >
            <LogIn className="size-4" /> Log in
          </Link>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const record = status.state === "none" ? null : status.record;
  const covered = status.state === "active" || status.state === "ending";
  const firstName = firstNameOf(user);

  // Phones: the profile card on top, then the sections, then sign out.
  // Desktop: the profile card stays on the left while the sections scroll on the right.
  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-5 pb-12 pt-6 sm:px-12 md:pt-12 lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start lg:gap-14">
        <aside className="lg:sticky lg:top-[calc(var(--site-header-h,0px)+2rem)] lg:transition-[top] lg:duration-300 lg:ease-out">
          <div className={`rounded-3xl border bg-card p-6 ${enter}`}>
            <div className="flex items-center gap-4 lg:flex-col lg:text-center">
              <Avatar
                name={user.name}
                seed={user.email}
                className="size-16 text-2xl lg:size-24 lg:text-4xl"
              />
              {/* lg:w-full: in the centred column a long name would otherwise widen past the card. */}
              <div className="min-w-0 flex-1 lg:w-full">
                <h1
                  className="line-clamp-2 text-[24px] font-medium leading-tight tracking-[-0.045em] wrap-anywhere lg:text-[28px]"
                  title={user.name}
                >
                  {user.name.trim() || "Your account"}
                </h1>
                <p className="truncate text-sm text-muted-foreground" title={user.email}>
                  {user.email}
                </p>
                {user.university && user.university !== "Other" && (
                  <p
                    className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold"
                    title={user.university}
                  >
                    <GraduationCap className="size-3.5 shrink-0" />{" "}
                    <span className="min-w-0 truncate">{user.university}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Quick numbers, each a shortcut. */}
            <div className="mt-6 grid grid-cols-3 rounded-2xl bg-muted/60 py-3 text-center [&>*+*]:border-l [&>*+*]:border-border">
              <Stat value={saved.length} label="Saved" to="/saved" />
              <Stat
                value={contacted.length}
                label="Messaged"
                {...(messaged > 0 ? { section: "messages" } : {})}
              />
              <Stat
                value={claims.length}
                label={claims.length === 1 ? "Request" : "Requests"}
                section="promise"
              />
            </div>

            {/* One action, not a repeat of the Plus section: get it, renew it, or how long is left. */}
            {status.state === "none" || status.state === "ended" ? (
              <RenewButton status={status} from="/account" className="mt-4 min-h-11 w-full" />
            ) : (
              <a
                href="#plus"
                onClick={smoothTo("plus")}
                className={`mt-4 flex min-h-11 items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 hover:bg-muted/40 ${press}`}
              >
                <span className="min-w-0 truncate text-sm font-semibold">Instay Plus</span>
                <PlusChip status={status} />
              </a>
            )}

            <button
              type="button"
              onClick={signOut}
              className={`mx-auto mt-3 hidden min-h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-muted-foreground hover:text-foreground lg:flex ${press}`}
            >
              <LogOut className="size-4" /> Sign out
            </button>
          </div>
        </aside>

        <div className="min-w-0">
          <p className="mt-10 hidden truncate text-[15px] text-muted-foreground lg:mt-0 lg:block">
            Hi {firstName}, here's everything in one place.
          </p>

          <Section id="plus" title="Instay Plus" order={1}>
            <PlusStatusCard status={status} from="/account" />
            {record && (
              <div className="mt-3 overflow-hidden rounded-2xl border">
                <button
                  type="button"
                  aria-expanded={receiptOpen}
                  aria-controls="receipt"
                  onClick={() => setReceiptOpen((open) => !open)}
                  className={`flex min-h-12 w-full items-center justify-between gap-3 px-5 text-left text-sm font-semibold ${rowPress}`}
                >
                  <span className="flex items-center gap-2.5">
                    <ReceiptText className="size-4 text-muted-foreground" /> Receipt
                    <span className="font-normal tabular-nums text-muted-foreground">
                      · {shortDate(record.paidAt)}
                    </span>
                  </span>
                  <ChevronDown
                    className={`size-4 text-muted-foreground transition-[rotate] duration-200 ease-out ${receiptOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {/* Opens by growing a 0fr → 1fr grid row, so the height animates without measuring. */}
                <div
                  id="receipt"
                  className={`grid transition-[grid-template-rows,opacity] ease-out motion-reduce:transition-none ${
                    receiptOpen
                      ? "grid-rows-[1fr] opacity-100 duration-200"
                      : "grid-rows-[0fr] opacity-0 duration-150"
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <dl className="divide-y border-t bg-muted/30 px-5 text-sm">
                      <Row label="Plan">{status.state !== "none" && status.plan.name}</Row>
                      <Row label="Paid" numeric>
                        {record.price}
                        {record.phone ? ` from +260 ${record.phone}` : ""}
                      </Row>
                      <Row label="On" numeric>
                        {shortDate(record.paidAt)}
                      </Row>
                      <Row label="Reference">
                        <span className="font-mono">{record.reference}</span>
                      </Row>
                      {record.email && <Row label="Receipt sent to">{record.email}</Row>}
                    </dl>
                  </div>
                </div>
              </div>
            )}
          </Section>

          <Section
            id="promise"
            title="Money-back Promise"
            order={2}
            action={
              covered && claims.length > 0 ? (
                <Link
                  to="/claim"
                  className={`inline-flex min-h-9 items-center gap-1 rounded-full bg-muted px-3.5 text-sm font-semibold hover:bg-foreground/10 ${press}`}
                >
                  <Plus className="size-4" /> New request
                </Link>
              ) : undefined
            }
          >
            {claims.length > 0 ? (
              <div className="space-y-3">
                {claims.map((claim) => (
                  <ClaimCard key={claim.reference} claim={claim} />
                ))}
              </div>
            ) : (
              <Link
                to={covered ? "/claim" : "/pricing"}
                className={`group flex items-center gap-4 rounded-2xl border p-5 hover:border-foreground/30 hover:bg-muted/30 ${press}`}
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <ShieldCheck className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {status.state !== "none" && covered
                      ? `Covered until ${shortDate(status.endsAt)}`
                      : "Not covered right now"}
                  </span>
                  <span className="block text-pretty text-sm text-muted-foreground">
                    {covered
                      ? "Home fake, taken or not as advertised? Ask for a refund or credit."
                      : "Get Plus to be covered by the Money-back Promise."}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-[translate] duration-150 ease-out group-hover:translate-x-0.5" />
              </Link>
            )}
          </Section>

          {messaged > 0 && (
            <Section id="messages" title="Messages" order={3}>
              <MessagedLandlords contacted={contacted} />
            </Section>
          )}

          <Section title="Your account" order={4}>
            <div className="divide-y overflow-hidden rounded-2xl border">
              <div className="flex min-h-16 items-center gap-4 px-5 py-3">
                <RowIcon icon={UserRound} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">Your details</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {user.phone || "No phone added"}
                    {user.university ? ` · ${user.university}` : ""}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground ${press}`}
                >
                  <Pencil className="size-3.5" /> Edit
                </button>
              </div>
              <Link
                to="/saved"
                className={`flex min-h-16 items-center gap-4 px-5 py-3 ${rowPress}`}
              >
                <RowIcon icon={Heart} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">Saved homes</span>
                  <span className="block text-sm tabular-nums text-muted-foreground">
                    {saved.length === 0
                      ? "Nothing saved yet"
                      : `${saved.length} ${saved.length === 1 ? "home" : "homes"}`}
                  </span>
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
              <div className="flex min-h-16 items-center gap-4 px-5 py-3">
                <RowIcon icon={Smartphone} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">Mobile money number</span>
                  <span className="block text-sm text-muted-foreground">
                    {momo ? (
                      <span className="tabular-nums">+260 {momo}</span>
                    ) : (
                      "None saved. We'll ask when you pay."
                    )}
                  </span>
                </span>
                {momo && (
                  <button
                    type="button"
                    onClick={() => {
                      forgetMomoNumber();
                      setMomo("");
                    }}
                    className={`min-h-9 rounded-full px-3.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground ${press}`}
                  >
                    Forget
                  </button>
                )}
              </div>
              <Link to="/help" className={`flex min-h-16 items-center gap-4 px-5 py-3 ${rowPress}`}>
                <RowIcon icon={LifeBuoy} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">Help and contact</span>
                  <span className="block text-sm text-muted-foreground">
                    Answers, or chat with our team
                  </span>
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            </div>
          </Section>

          <button
            type="button"
            onClick={signOut}
            className={`mx-auto mt-8 flex min-h-11 items-center gap-2 rounded-full px-4 text-[15px] font-medium text-muted-foreground hover:text-foreground lg:hidden ${press}`}
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      </main>
      <SiteFooter />
      <EditProfileDialog user={user} open={editing} onOpenChange={setEditing} />
      <DemoControls claimRef={claims[0]?.reference} />
    </div>
  );
}

// One quick entrance per visit: the profile card, then each section ~40ms after the last.
// Reduced motion keeps only the fade.
const enter =
  "animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-300 ease-out motion-reduce:slide-in-from-bottom-0";
const stagger = [0, 40, 90, 130, 170];

/** Scrolls smoothly to a section (it already leaves room for the header). */
function smoothTo(id: string) {
  return (event: React.MouseEvent) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", `#${id}`);
  };
}

function Section({
  id,
  title,
  order = 0,
  children,
  action,
}: {
  id?: string;
  title: string;
  order?: number;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section
      id={id}
      style={{ animationDelay: `${stagger[order] ?? 170}ms` }}
      className={`mt-10 scroll-mt-[calc(var(--site-header-h,0px)+1.5rem)] lg:mt-8 lg:first-of-type:mt-6 ${enter}`}
    >
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <h2 className="text-balance text-xl font-medium tracking-[-0.035em] md:text-[22px]">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function RowIcon({ icon: Icon }: { icon: ComponentType<{ className?: string }> }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
      <Icon className="size-[18px]" />
    </span>
  );
}

/** A quick number. Zero stays quiet so the eye lands on what's there. */
function Stat({
  value,
  label,
  to,
  section,
}: {
  value: number;
  label: string;
  to?: "/saved";
  section?: string;
}) {
  const body = (
    <>
      <span
        className={`block text-xl font-medium tabular-nums tracking-[-0.03em] ${value === 0 ? "text-muted-foreground/50" : ""}`}
      >
        {value}
      </span>
      <span className="block text-xs text-muted-foreground">{label}</span>
    </>
  );
  const cls =
    "block px-1 outline-none transition-colors duration-150 hover:text-primary focus-visible:text-primary focus-visible:underline";
  if (to)
    return (
      <Link to={to} className={cls}>
        {body}
      </Link>
    );
  if (section)
    return (
      <a href={`#${section}`} onClick={smoothTo(section)} className={cls}>
        {body}
      </a>
    );
  return <span className="block px-1">{body}</span>;
}

function Row({
  label,
  children,
  numeric,
}: {
  label: string;
  children: ReactNode;
  numeric?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd
        className={`min-w-0 text-right font-medium wrap-anywhere ${numeric ? "tabular-nums" : ""}`}
      >
        {children}
      </dd>
    </div>
  );
}

/** Dev only: switch Plus between its states, and move the newest request along. */
function DemoControls({ claimRef }: { claimRef: string | undefined }) {
  if (!import.meta.env.DEV) return null;
  const plusModes: [string, () => void][] = [
    ["No Plus", () => setPlus(null)],
    [
      "Active",
      () => {
        setPlus("assisted", { phone: "97 123 4567" });
        setPlusDaysLeft(18);
      },
    ],
    [
      "Ending",
      () => {
        setPlus("assisted", { phone: "97 123 4567" });
        setPlusDaysLeft(2);
      },
    ],
    [
      "Ended",
      () => {
        setPlus("assisted", { phone: "97 123 4567" });
        setPlusDaysLeft(0);
      },
    ],
  ];
  const claimModes: ClaimStatus[] = ["reviewing", "refunded", "credited", "declined"];
  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-16px)] -translate-x-1/2 gap-0.5 overflow-x-auto rounded-full bg-neutral-200 p-1 font-[system-ui] text-xs shadow">
      {plusModes.map(([label, run]) => (
        <button
          key={label}
          type="button"
          onClick={run}
          className="whitespace-nowrap rounded-full px-3 py-1.5 text-neutral-700 hover:bg-white"
        >
          {label}
        </button>
      ))}
      {claimRef &&
        claimModes.map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() =>
              void setClaimStatus(claimRef, mode).then((r) => r.error && console.warn(r.error))
            }
            className="whitespace-nowrap rounded-full px-3 py-1.5 text-neutral-500 hover:bg-white"
          >
            {mode}
          </button>
        ))}
    </div>
  );
}
