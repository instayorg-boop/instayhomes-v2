import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ChevronDown,
  ChevronRight,
  GraduationCap,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  LogOut,
  Pencil,
  UserRound,
  Plus,
  ReceiptText,
  ShieldCheck,
  Smartphone,
} from "@/components/icons";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { button } from "@/components/calm-ui";
import { PagePanel } from "@/components/page-bits";
import { Avatar, PlusChip, useSignOut } from "@/components/account-menu";
import { EditProfileDialog } from "@/components/edit-profile";
import { ClaimCard } from "@/components/claim-status";
import { PlusStatusCard } from "@/components/plus-status";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { MessagedLandlords, useMessagedRows } from "@/components/welcome-back";
import { useClaims, useContacted, useSavedIds } from "@/lib/activity";
import { useAuth } from "@/lib/auth";
import {
  firstName as firstNameOf,
  forgetMomoNumber,
  rememberedMomoNumber,
  shortDate,
  usePlusStatus,
  useSignedInUser,
} from "@/lib/plus";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Your account | Instay Homes" },
      {
        name: "description",
        content: "Manage your Instay Homes account, access plan and saved homes.",
      },
      { property: "og:title", content: "Your account | Instay Homes" },
      {
        property: "og:description",
        content: "Manage your Instay Homes account, access plan and saved homes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

// Rows inside a grouped list: colour only, with an inset focus outline.
const rowPress =
  "transition-colors duration-150 ease-out hover:bg-muted focus-visible:-outline-offset-2!";

function AccountPage() {
  const { user, loading } = useSignedInUser();
  const status = usePlusStatus();
  const claims = useClaims();
  const contacted = useContacted();
  const messaged = useMessagedRows(contacted).length;
  const saved = useSavedIds();
  const signOut = useSignOut();
  const { isAdmin } = useAuth();
  const [momo, setMomo] = useState("");
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  useEffect(() => setMomo(rememberedMomoNumber()), []);

  // Don't flash the "log in" prompt while the session is still being checked.
  if (loading) {
    return (
      <div className="min-h-svh bg-page text-foreground">
        <SiteHeader />
        <PagePanel>
          {/* Skeletons wait 120ms so a fast load doesn't flash them. */}
          <main
            className="mx-auto min-h-[60svh] max-w-6xl space-y-3 px-4 py-5 animate-in fade-in-0 fill-mode-backwards delay-[120ms] sm:px-6"
            aria-busy="true"
            aria-label="Loading your account"
          >
            <div className="h-12 w-64 animate-pulse rounded-md bg-muted" />
            <div className="h-24 max-w-[960px] animate-pulse rounded-2xl bg-muted" />
            <div className="h-40 max-w-[960px] animate-pulse rounded-2xl bg-muted" />
          </main>
        </PagePanel>
        <SiteFooter />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-svh bg-page text-foreground">
        <SiteHeader />
        <PagePanel>
          <main className="flex min-h-[60svh] flex-col items-center justify-center px-6 py-10 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-tint text-primary">
              <UserRound className="size-6" aria-hidden />
            </span>
            <h1 className="type-heading mt-3">Log in to see your account</h1>
            <p className="mt-1 max-w-sm text-muted-foreground">
              Your Plus, receipts, saved homes and money-back requests are all here.
            </p>
            <Link to="/login" search={{ from: "/account" }} className={`${button.primary} mt-4`}>
              <LogIn className="size-4" /> Log in
            </Link>
          </main>
        </PagePanel>
        <SiteFooter />
      </div>
    );
  }

  const record = status.state === "none" ? null : status.record;
  const covered = status.state === "active" || status.state === "ending";
  const firstName = firstNameOf(user);

  // A header band with who you are, three shortcut numbers, then one form row per area.
  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <PagePanel>
        <header className="border-b px-4 py-4 sm:px-6">
          <div className="mx-auto flex max-w-[1104px] flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={user.name} email={user.email} className="size-14 text-lg" />
              <div className="min-w-0">
                <h1 className="type-page line-clamp-2 wrap-anywhere" title={user.name}>
                  {user.name.trim() || "Your account"}
                </h1>
                <p className="truncate text-muted-foreground" title={user.email}>
                  {user.email}
                </p>
                {user.university && user.university !== "Other" && (
                  <p
                    className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium"
                    title={user.university}
                  >
                    <GraduationCap className="size-3 shrink-0" />
                    <span className="min-w-0 truncate">{user.university}</span>
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(status.state === "active" || status.state === "ending") && (
                <a href="#plus" onClick={smoothTo("plus")} className="rounded-full">
                  <PlusChip status={status} />
                </a>
              )}
              {isAdmin && (
                <Link to="/admin" className={button.outline}>
                  <LayoutDashboard className="size-4" /> Admin dashboard
                </Link>
              )}
              <button type="button" onClick={signOut} className={button.ghost}>
                <LogOut className="size-4" /> Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
          <div className="max-w-[960px]">
            <div className="grid grid-cols-3 gap-3">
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
            <p className="mt-2 truncate text-xs text-muted-foreground">
              Hi {firstName}, here&apos;s everything in one place.
            </p>

            <div className="mt-3 divide-y border-t">
              <Section id="plus" title="Instay Plus" hint="Your chats with landlords." order={1}>
                <PlusStatusCard status={status} from="/account" />
                {record && (
                  <div className="mt-3 overflow-hidden rounded-xl border">
                    <button
                      type="button"
                      aria-expanded={receiptOpen}
                      aria-controls="receipt"
                      onClick={() => setReceiptOpen((open) => !open)}
                      className={`flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left font-medium ${rowPress}`}
                    >
                      <span className="flex items-center gap-2">
                        <ReceiptText className="size-4 text-muted-foreground" /> Receipt
                        <span className="text-[13px] font-normal tabular-nums text-muted-foreground">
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
                        <dl className="divide-y border-t px-4 text-[13px]">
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
                hint="Your cover and requests."
                order={2}
                action={
                  covered && claims.length > 0 ? (
                    <Link to="/claim" className={`${button.outline} h-8! px-2.5! text-[13px]!`}>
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
                    className="group flex items-center gap-3 rounded-2xl border bg-card p-4 transition-[scale,border-color] duration-150 ease-out hover:border-primary active:scale-[0.98]"
                  >
                    <RowIcon icon={ShieldCheck} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {status.state !== "none" && covered
                          ? `Covered until ${shortDate(status.endsAt)}`
                          : "Not covered right now"}
                      </span>
                      <span className="block text-pretty text-[13px] text-muted-foreground">
                        {covered
                          ? "Home fake, taken or materially different from its listing? Ask us to review it."
                          : "Get Plus to be covered by the Money-back Promise."}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-[translate] duration-150 ease-out group-hover:translate-x-0.5" />
                  </Link>
                )}
              </Section>

              {messaged > 0 && (
                <Section
                  id="messages"
                  title="Messages"
                  hint="Landlords you've contacted."
                  order={3}
                >
                  <MessagedLandlords contacted={contacted} />
                </Section>
              )}

              <Section title="Your account" hint="Used when you chat and pay." order={4}>
                <div className="divide-y overflow-hidden rounded-2xl border bg-card">
                  <div className="flex items-center gap-3 px-4 py-3">
                    <RowIcon icon={UserRound} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">Your details</span>
                      <span className="block truncate text-[13px] text-muted-foreground">
                        {user.phone || "No phone added"}
                        {user.university ? ` · ${user.university}` : ""}
                      </span>
                    </span>
                    <button type="button" onClick={() => setEditing(true)} className={button.ghost}>
                      <Pencil className="size-4" /> Edit
                    </button>
                  </div>
                  <Link to="/saved" className={`flex items-center gap-3 px-4 py-3 ${rowPress}`}>
                    <RowIcon icon={Heart} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">Saved homes</span>
                      <span className="block text-[13px] tabular-nums text-muted-foreground">
                        {saved.length === 0
                          ? "Nothing saved yet"
                          : `${saved.length} ${saved.length === 1 ? "home" : "homes"}`}
                      </span>
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                  <div className="flex items-center gap-3 px-4 py-3">
                    <RowIcon icon={Smartphone} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">Mobile money number</span>
                      <span className="block text-[13px] text-muted-foreground">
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
                        className={button.ghost}
                      >
                        Forget
                      </button>
                    )}
                  </div>
                  <Link to="/help" className={`flex items-center gap-3 px-4 py-3 ${rowPress}`}>
                    <RowIcon icon={LifeBuoy} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">Help and contact</span>
                      <span className="block text-[13px] text-muted-foreground">
                        Answers, or chat with our team
                      </span>
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                </div>
              </Section>
            </div>
          </div>
        </main>
      </PagePanel>
      <SiteFooter />
      <EditProfileDialog user={user} open={editing} onOpenChange={setEditing} />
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
  hint,
  order = 0,
  children,
  action,
}: {
  id?: string;
  title: string;
  hint?: string;
  order?: number;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section
      id={id}
      style={{ animationDelay: `${stagger[order] ?? 170}ms` }}
      className={`grid scroll-mt-[calc(var(--site-header-h,0px)+1rem)] gap-4 py-6 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8 ${enter}`}
    >
      <div>
        <h2 className="type-title">{title}</h2>
        {hint && <p className="mt-1 text-[13px] text-muted-foreground">{hint}</p>}
        {action && <div className="mt-3">{action}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function RowIcon({ icon: Icon }: { icon: ComponentType<{ className?: string }> }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tint text-primary">
      <Icon className="size-5" />
    </span>
  );
}

/** A KPI card. Zero stays quiet so the eye lands on what's there. */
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
  const clickable = Boolean(to || section);
  const body = (
    <>
      <span className="flex items-center justify-between gap-1 font-medium text-muted-foreground">
        <span className="truncate">{label}</span>
        {clickable && (
          <ChevronRight className="size-4 shrink-0 transition-colors duration-150 group-hover:text-primary" />
        )}
      </span>
      <span className={`type-stat mt-1 block ${value === 0 ? "text-muted-foreground" : ""}`}>
        {value}
      </span>
    </>
  );
  const base = "block min-w-0 rounded-2xl border bg-card p-3 sm:p-4";
  const cls = `group ${base} transition-[scale,border-color] duration-150 ease-out hover:border-primary active:scale-[0.98]`;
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
  return <span className={base}>{body}</span>;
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
    <div className="flex justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd
        className={`min-w-0 text-right font-medium wrap-anywhere ${numeric ? "tabular-nums" : ""}`}
      >
        {children}
      </dd>
    </div>
  );
}
