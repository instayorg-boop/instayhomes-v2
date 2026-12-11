// A thin strip at the very top of every student page: we're a registered company, and here's
// how to check. It sticks to the top, even while scrolling. "Check us" opens the
// registration details in place (a sheet on phones, a window on desktop) instead of a new page.
// On opening day, until paying for access opens at 17:00, a slim countdown bar sits above it.
import { useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  X,
} from "@/components/icons";
import { useEffect, useState, type ReactNode } from "react";
import { button } from "@/components/calm-ui";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { VerifiedIcon } from "@/components/verified-badge";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePaymentsCountdown } from "@/components/launch-countdown";
import { company } from "@/lib/company";

// Centred modal, 568px at most; a bottom sheet under 640px. The close button moves to the top left.
const modal =
  "flex max-h-[min(85dvh,780px)] max-w-[568px] flex-col gap-0 overflow-hidden p-0 shadow-xl sm:rounded-2xl max-sm:bottom-0 max-sm:top-auto max-sm:max-h-[92dvh] max-sm:translate-y-0 max-sm:rounded-t-2xl [&>button:last-child]:left-3 [&>button:last-child]:right-auto [&>button:last-child]:top-3 [&>button:last-child]:rounded-full [&>button:last-child]:p-2";

export function RegisteredStrip() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);
  const payments = usePaymentsCountdown();
  const hidden = path.startsWith("/admin");

  // The strips' total height, for page parts that sit just below them (see the search header).
  useEffect(() => {
    const root = document.documentElement;
    if (hidden) root.style.removeProperty("--top-strip-h");
    else root.style.setProperty("--top-strip-h", payments.paused ? "3.5rem" : "2rem");
  }, [hidden, payments.paused]);

  if (hidden) return null;
  return (
    <>
      {/* Sticky, not fixed: it sits in the page's own flow, so at the top nothing can start
          underneath it, even while an iPhone bounces the page. Once you scroll it stays pinned
          to the top; the site header sits just below it. */}
      <div id="registered-strip" className="sticky top-0 z-50">
        {/* Opening day only: a slim countdown above the registration strip until 17:00. */}
        {payments.paused && (
          <div className="flex h-6 w-full items-center justify-center gap-1.5 bg-primary px-4 text-[11px] font-medium text-primary-foreground md:text-xs">
            <Clock className="size-3 shrink-0" />
            <span className="truncate">
              <span className="hidden sm:inline">Browse freely now. </span>Paying for access opens
              at 17:00
            </span>
            <span
              aria-hidden
              className="shrink-0 rounded-full bg-primary-foreground/20 px-1.5 font-semibold tabular-nums"
            >
              {payments.label}
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group flex h-8 w-full items-center justify-center gap-1.5 bg-foreground px-4 text-xs font-medium text-background/85 hover:text-background md:text-[13px]"
        >
          <VerifiedIcon className="size-3.5 shrink-0" />
          <span className="truncate">
            <span className="hidden sm:inline">{company.legalName} · </span>Registered with PACRA ·
            No. {company.registrationNumber}
          </span>
          <span className="flex shrink-0 items-center text-background underline-offset-4 group-hover:underline">
            Check us <ChevronRight className="size-3.5" />
          </span>
        </button>
      </div>
      <RegistrationSheet open={open} onOpenChange={setOpen} />
    </>
  );
}

/** PACRA's own logo (from pacra.org.zm) beside who they are, so students recognise the registry. */
function PacraSeal() {
  return (
    <div className="flex items-center gap-3.5">
      <img
        src="/pacra-logo.svg"
        alt="PACRA"
        width={932}
        height={470}
        className="h-10 w-auto shrink-0"
      />
      <span className="h-8 w-px bg-border" aria-hidden />
      <span className="text-xs text-muted-foreground">
        Patents and Companies
        <br />
        Registration Agency
      </span>
    </div>
  );
}

function CopyNumber() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(company.registrationNumber).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        });
      }}
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-muted-foreground transition-[scale,color,background-color] duration-150 hover:bg-muted hover:text-foreground active:scale-95"
    >
      {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

const details: [string, ReactNode][] = [
  ["Company name", company.legalName],
  [
    "Company no.",
    <span key="no" className="inline-flex flex-wrap items-center gap-1.5">
      <span className="font-mono tabular-nums">{company.registrationNumber}</span>
      <CopyNumber />
    </span>,
  ],
  ["Registered with", "Patents and Companies Registration Agency (PACRA)"],
  ["Incorporated", company.incorporated],
  ["Registered address", company.registeredAddress],
];

/** Each view eases in when it appears (details ↔ certificate), with no movement for reduced motion. */
const enter =
  "animate-in fade-in-0 slide-in-from-bottom-1 duration-200 ease-out motion-reduce:slide-in-from-bottom-0";

const checks = [
  "Open our Certificate of Incorporation below.",
  "Scan the QR code printed on it with your phone camera.",
  "Or search our company number on the PACRA website.",
];

function Body() {
  return (
    <div className={enter}>
      <PacraSeal />
      <p className="type-heading mt-4">A registered Zambian company</p>
      <p className="mt-1 text-muted-foreground">
        Instay Homes is incorporated under the Companies Act and listed on the national companies
        register. You don&apos;t have to take our word for it.
      </p>

      <dl className="mt-4 divide-y rounded-2xl border">
        {details.map(([label, value]) => (
          <div key={label} className="grid gap-0.5 px-4 py-3 sm:grid-cols-[140px_1fr] sm:gap-4">
            <dt className="text-[13px] text-muted-foreground">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">
        The registered address is our legal address, not a walk-in office.
      </p>

      <h3 className="type-subtitle mt-5">Check it yourself</h3>
      <ol className="mt-3 space-y-2">
        {checks.map((step, i) => (
          <li key={step} className="flex items-start gap-3 text-muted-foreground">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-tint text-xs font-medium tabular-nums text-primary">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The certificate on its own, full width. */
function CertificateView() {
  return (
    <div className={enter}>
      <img
        src={company.certificateImage}
        alt={`${company.legalName} Certificate of Incorporation from PACRA`}
        width={1100}
        height={1556}
        className="block h-auto w-full rounded-lg border"
      />
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Watermarked &quot;for verification only&quot;. Scan the QR code to check it against
        PACRA&apos;s records.
      </p>
    </div>
  );
}

export function RegistrationSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();
  const [viewing, setViewing] = useState(false);
  const change = (next: boolean) => {
    onOpenChange(next);
    if (!next) setViewing(false);
  };

  const heading = viewing ? "Certificate of Incorporation" : "Our registration";
  const description = viewing ? "Our PACRA certificate." : "Our company registration with PACRA.";
  const title = "font-sans text-sm font-semibold leading-5 tracking-normal";
  const content = (
    <>
      <div key={heading} className="min-h-0 overflow-y-auto overscroll-contain p-5">
        {viewing ? <CertificateView /> : <Body />}
      </div>
      <div className="flex shrink-0 flex-col-reverse gap-2 border-t max-sm:*:h-11 max-sm:*:w-full sm:flex-row sm:justify-end px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {viewing ? (
          <>
            <button type="button" onClick={() => setViewing(false)} className={button.outline}>
              <ArrowLeft className="size-4" /> Back
            </button>
            <a
              href={company.certificateImage}
              target="_blank"
              rel="noreferrer"
              className={button.primary}
            >
              Open full size <ExternalLink className="size-4" />
            </a>
          </>
        ) : (
          <>
            <a
              href={company.registryUrl}
              target="_blank"
              rel="noreferrer"
              className={button.outline}
            >
              <img src="/pacra-logo.svg" alt="" className="h-4 w-auto" /> Verify on PACRA
              <ExternalLink className="size-4" />
            </a>
            <button type="button" onClick={() => setViewing(true)} className={button.primary}>
              <FileText className="size-4" /> View certificate
            </button>
          </>
        )}
      </div>
    </>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={change} shouldScaleBackground={false}>
        <DrawerContent className="max-h-[92dvh] overflow-hidden rounded-t-2xl">
          <div className="relative flex min-h-14 shrink-0 items-center justify-center border-b px-14">
            <button
              type="button"
              aria-label="Close"
              onClick={() => change(false)}
              className="absolute left-3 rounded-full p-2 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
            <DrawerTitle className={title}>{heading}</DrawerTitle>
            <DrawerDescription className="sr-only">{description}</DrawerDescription>
          </div>
          {content}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className={modal}>
        <div className="flex min-h-14 shrink-0 items-center justify-center border-b px-14">
          <DialogTitle className={title}>{heading}</DialogTitle>
          <DialogDescription className="sr-only">{description}</DialogDescription>
        </div>
        {content}
      </DialogContent>
    </Dialog>
  );
}
