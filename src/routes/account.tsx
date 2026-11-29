import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Heart, LogIn, LogOut, ShieldCheck, Smartphone } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Avatar, useSignOut } from "@/components/account-menu";
import { ClaimCard } from "@/components/claim-status";
import { PlusStatusCard } from "@/components/plus-status";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { MessagedLandlords } from "@/components/welcome-back";
import { setClaimStatus, useClaims, useContacted, useSavedIds, type ClaimStatus } from "@/lib/activity";
import {
  forgetMomoNumber,
  rememberedMomoNumber,
  setPlus,
  setPlusDaysLeft,
  shortDate,
  usePlusStatus,
  usePlusUser,
} from "@/lib/plus";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Your account | Instayhomes" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

const press = "transition-[scale,background-color,border-color,color] duration-150 ease-out active:scale-[0.97]";

function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-extrabold tracking-[-0.035em] md:text-2xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function AccountPage() {
  const user = usePlusUser();
  const status = usePlusStatus();
  const claims = useClaims();
  const contacted = useContacted();
  const saved = useSavedIds();
  const signOut = useSignOut();
  const [momo, setMomo] = useState("");
  useEffect(() => setMomo(rememberedMomoNumber()), []);

  if (!user) {
    return (
      <div className="min-h-svh bg-background text-foreground">
        <SiteHeader />
        <main className="mx-auto flex min-h-[60svh] max-w-md flex-col items-center justify-center px-5 py-16 text-center">
          <h1 className="text-[30px] font-extrabold leading-[1.02] tracking-[-0.05em]">Log in to see your account</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">Your Plus, receipts, saved homes and Tenant Protection requests are all here.</p>
          <Link to="/login" search={{ from: "/account" }} className={`mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground ${press}`}>
            <LogIn className="size-4" /> Log in
          </Link>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const record = status.state === "none" ? null : status.record;
  const covered = status.state === "active" || status.state === "ending";

  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 pb-24 pt-8 md:pt-14">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} className="size-16 text-2xl" />
          <div className="min-w-0">
            <h1 className="truncate text-[28px] font-extrabold leading-tight tracking-[-0.05em] md:text-4xl">{user.name}</h1>
            <p className="truncate text-sm text-muted-foreground">
              {user.email}
              {user.university && user.university !== "Other" ? ` · ${user.university}` : ""}
            </p>
          </div>
        </div>

        <Section title="Instayhomes Plus">
          <PlusStatusCard status={status} from="/account" />
          {record && (
            <dl className="mt-3 divide-y rounded-2xl border px-5 text-sm">
              <Row label="Plan">{status.state !== "none" && status.plan.name}</Row>
              <Row label="Paid">{record.price}{record.phone ? ` from +260 ${record.phone}` : ""}</Row>
              <Row label="On">{shortDate(record.paidAt)}</Row>
              <Row label="Reference"><span className="font-mono">{record.reference}</span></Row>
              {record.email && <Row label="Receipt sent to">{record.email}</Row>}
            </dl>
          )}
        </Section>

        <Section
          title="Tenant Protection"
          action={covered && claims.length > 0 ? <Link to="/claim" className="text-sm font-semibold underline underline-offset-4">New request</Link> : undefined}
        >
          {claims.length > 0 ? (
            <div className="space-y-3">
              {claims.map((claim) => <ClaimCard key={claim.reference} claim={claim} />)}
            </div>
          ) : (
            <Link to="/claim" className={`group flex items-center gap-4 rounded-2xl border p-5 hover:border-foreground ${press}`}>
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <ShieldCheck className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{status.state !== "none" && covered ? `Covered until ${shortDate(status.endsAt)}` : "Not covered right now"}</span>
                <span className="block text-sm text-muted-foreground">
                  {covered ? "Home fake, taken or not as advertised? Ask for a refund or credit." : "Tenant Protection comes with Plus."}
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </Section>

        {contacted.length > 0 && (
          <Section title="Messages">
            <MessagedLandlords contacted={contacted} />
          </Section>
        )}

        <Section title="More">
          <div className="divide-y rounded-2xl border">
            <Link to="/saved" className="flex items-center gap-3 px-5 py-4 font-semibold hover:bg-muted/60">
              <Heart className="size-5 text-muted-foreground" /> Saved homes
              <span className="ml-auto text-sm font-normal text-muted-foreground">{saved.length}</span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
            <div className="flex items-center gap-3 px-5 py-4">
              <Smartphone className="size-5 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Mobile money number</span>
                <span className="block text-sm text-muted-foreground">{momo ? `+260 ${momo}` : "None saved. We'll ask when you pay."}</span>
              </span>
              {momo && (
                <button
                  type="button"
                  onClick={() => {
                    forgetMomoNumber();
                    setMomo("");
                  }}
                  className="text-sm font-semibold underline underline-offset-4"
                >
                  Forget
                </button>
              )}
            </div>
            <button type="button" onClick={signOut} className="flex w-full items-center gap-3 px-5 py-4 text-left font-semibold hover:bg-muted/60">
              <LogOut className="size-5 text-muted-foreground" /> Sign out
            </button>
          </div>
        </Section>
      </main>
      <SiteFooter />
      <DemoControls claimRef={claims[0]?.reference} />
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium">{children}</dd>
    </div>
  );
}

/** Dev only: switch Plus between its states, and move the newest request along. */
function DemoControls({ claimRef }: { claimRef: string | undefined }) {
  if (!import.meta.env.DEV) return null;
  const plusModes: [string, () => void][] = [
    ["No Plus", () => setPlus(null)],
    ["Active", () => { setPlus("assisted", { phone: "97 123 4567" }); setPlusDaysLeft(18); }],
    ["Ending", () => { setPlus("assisted", { phone: "97 123 4567" }); setPlusDaysLeft(2); }],
    ["Ended", () => { setPlus("assisted", { phone: "97 123 4567" }); setPlusDaysLeft(0); }],
  ];
  const claimModes: ClaimStatus[] = ["reviewing", "refunded", "credited", "declined"];
  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-16px)] -translate-x-1/2 gap-0.5 overflow-x-auto rounded-full bg-neutral-200 p-1 font-[system-ui] text-xs shadow">
      {plusModes.map(([label, run]) => (
        <button key={label} type="button" onClick={run} className="whitespace-nowrap rounded-full px-3 py-1.5 text-neutral-700 hover:bg-white">
          {label}
        </button>
      ))}
      {claimRef &&
        claimModes.map((mode) => (
          <button key={mode} type="button" onClick={() => setClaimStatus(claimRef, mode)} className="whitespace-nowrap rounded-full px-3 py-1.5 text-neutral-500 hover:bg-white">
            {mode}
          </button>
        ))}
    </div>
  );
}
