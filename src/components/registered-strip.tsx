// A thin strip at the very top of every student page: we're a registered company, and here's
// how to check. It sticks to the top, even while scrolling. "Check us" opens the
// registration details in place (a sheet on phones, a window on desktop) instead of a new page.
import { useRouterState } from "@tanstack/react-router";
import { ArrowLeft, Check, ChevronRight, Copy, ExternalLink, FileText, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { VerifiedIcon } from "@/components/verified-badge";
import { useIsMobile } from "@/hooks/use-mobile";
import { company } from "@/lib/company";

export function RegisteredStrip() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);
  if (path.startsWith("/admin")) return null;
  return (
    <>
      {/* Sticky, not fixed: it sits in the page's own flow, so at the top nothing can start
          underneath it, even while an iPhone bounces the page. Once you scroll it stays pinned
          to the top; the site header sits just below it. */}
      <button
        type="button"
        id="registered-strip"
        onClick={() => setOpen(true)}
        className="group sticky top-0 z-50 flex h-8 w-full items-center justify-center gap-1.5 bg-neutral-950 px-4 text-[12px] font-medium text-white/85 hover:text-white md:text-[13px]"
      >
        <VerifiedIcon className="size-3.5 shrink-0" />
        <span className="truncate">
          <span className="hidden sm:inline">{company.legalName} · </span>Registered with PACRA ·
          No. {company.registrationNumber}
        </span>
        <span className="flex shrink-0 items-center font-semibold text-white underline-offset-2 group-hover:underline">
          Check us <ChevronRight className="size-3.5" />
        </span>
      </button>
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
      <span className="text-[11px] font-medium uppercase leading-[1.35] tracking-[0.1em] text-muted-foreground">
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
      {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

const details: [string, ReactNode][] = [
  ["Company name", company.legalName],
  [
    "Company no.",
    <span key="no" className="inline-flex flex-wrap items-center gap-1.5">
      <span className="font-mono tracking-wide">{company.registrationNumber}</span>
      <CopyNumber />
    </span>,
  ],
  ["Registered with", "Patents and Companies Registration Agency (PACRA)"],
  ["Incorporated", company.incorporated],
  ["Registered address", company.registeredAddress],
];

/** Shared button shape: full width and 48px tall on phones, side by side on wider screens. */
const pill =
  "inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold transition-[scale,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] sm:h-11 sm:flex-1 sm:text-sm";

/** Each view eases in when it appears (details ↔ certificate), with no movement for reduced motion. */
const enter =
  "animate-in fade-in-0 slide-in-from-bottom-1 duration-200 ease-out motion-reduce:slide-in-from-bottom-0";

const checks = [
  "Open our Certificate of Incorporation below.",
  "Scan the QR code printed on it with your phone camera.",
  "Or search our company number on the PACRA website.",
];

function Certificate({ onOpen, className = "" }: { onOpen: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="View our Certificate of Incorporation"
      className={`group relative block overflow-hidden rounded-lg bg-white shadow-[0_18px_40px_-16px_rgba(0,0,0,0.35)] ring-1 ring-black/10 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1 motion-reduce:transition-none ${className}`}
    >
      <img
        src={company.certificateImage}
        alt=""
        width={1100}
        height={1556}
        className="block h-auto w-full"
      />
      <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-10 text-xs font-semibold text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
        <FileText className="size-3.5" /> View certificate
      </span>
    </button>
  );
}

function Body({ onViewCertificate, Title, Description }: BodyProps) {
  return (
    <div className={enter}>
      <PacraSeal />
      <Title className="mt-5 text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] md:text-[34px]">
        A registered Zambian company
      </Title>
      <Description className="mt-2 text-[15px] text-muted-foreground">
        Instay Homes is incorporated under the Companies Act and listed on the national companies
        register. You don't have to take our word for it.
      </Description>

      <dl className="mt-6 divide-y rounded-xl border">
        {details.map(([label, value]) => (
          <div key={label} className="grid gap-0.5 px-4 py-3 sm:grid-cols-[140px_1fr] sm:gap-4">
            <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground sm:pt-0.5">
              {label}
            </dt>
            <dd className="text-sm font-medium text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 px-1 text-xs text-muted-foreground">
        The registered address is our legal address, not a walk-in office.
      </p>

      <h3 className="mt-6 text-sm font-semibold">Check it yourself</h3>
      <ol className="mt-3 space-y-2.5">
        {checks.map((step, i) => (
          <li key={step} className="flex items-start gap-3 text-sm text-muted-foreground">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold tabular-nums text-foreground">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>

      {/* sm:flex-1 only: flex-1 in a column sets the height basis to 0 and squashes the buttons. */}
      <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onViewCertificate}
          className={`${pill} bg-neutral-950 text-white hover:bg-neutral-800`}
        >
          <FileText className="size-4" /> View certificate
        </button>
        <a
          href={company.registryUrl}
          target="_blank"
          rel="noreferrer"
          className={`${pill} border border-border bg-background hover:bg-muted`}
        >
          <img src="/pacra-logo.svg" alt="" className="h-4 w-auto" /> Verify on PACRA
          <ExternalLink className="size-3.5 text-muted-foreground" />
        </a>
      </div>
    </div>
  );
}

type BodyProps = {
  onViewCertificate: () => void;
  Title: typeof DialogTitle | typeof DrawerTitle;
  Description: typeof DialogDescription | typeof DrawerDescription;
};

/** The certificate on its own, full width, with a way back to the details. */
function CertificateView({ onBack }: { onBack: () => void }) {
  return (
    <div className={enter}>
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full py-1 pr-2 text-sm font-semibold hover:text-muted-foreground"
        >
          <ArrowLeft className="size-4" /> Back
        </button>
        <a
          href={company.certificateImage}
          target="_blank"
          rel="noreferrer"
          className="mr-10 inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
        >
          Open full size <ExternalLink className="size-3.5" />
        </a>
      </div>
      <img
        src={company.certificateImage}
        alt={`${company.legalName} Certificate of Incorporation from PACRA`}
        width={1100}
        height={1556}
        className="mt-4 block h-auto w-full rounded-lg ring-1 ring-black/10"
      />
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Watermarked "for verification only". Scan the QR code to check it against PACRA's records.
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

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={change} shouldScaleBackground={false}>
        <DrawerContent className="max-h-[92dvh] overflow-hidden">
          <button
            type="button"
            aria-label="Close"
            onClick={() => change(false)}
            className="absolute right-4 top-4 z-10 rounded-full p-1.5 text-muted-foreground transition-[scale,color] duration-150 ease-out hover:text-foreground active:scale-90"
          >
            <X className="size-5" />
          </button>
          <div className="overflow-y-auto overscroll-contain px-5 pb-8 pt-4">
            {viewing ? (
              <>
                <DrawerTitle className="sr-only">Certificate of Incorporation</DrawerTitle>
                <DrawerDescription className="sr-only">Our PACRA certificate.</DrawerDescription>
                <CertificateView onBack={() => setViewing(false)} />
              </>
            ) : (
              <Body
                onViewCertificate={() => setViewing(true)}
                Title={DrawerTitle}
                Description={DrawerDescription}
              />
            )}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className="max-h-[90dvh] max-w-4xl gap-0 overflow-hidden p-0 sm:rounded-2xl [&>button:last-child]:z-10 [&>button:last-child]:rounded-full [&>button:last-child]:p-1.5">
        {viewing ? (
          <div className="overflow-y-auto p-8">
            <DialogTitle className="sr-only">Certificate of Incorporation</DialogTitle>
            <DialogDescription className="sr-only">Our PACRA certificate.</DialogDescription>
            <div className="mx-auto max-w-xl">
              <CertificateView onBack={() => setViewing(false)} />
            </div>
          </div>
        ) : (
          <div className="grid max-h-[90dvh] md:grid-cols-[1fr_320px]">
            <div className="overflow-y-auto p-8 md:p-10">
              <Body
                onViewCertificate={() => setViewing(true)}
                Title={DialogTitle}
                Description={DialogDescription}
              />
            </div>
            {/* The certificate itself on a soft panel, so the proof sits right beside the claim. */}
            <div className="hidden flex-col items-center justify-center gap-4 border-l bg-neutral-100 p-8 md:flex">
              <Certificate onOpen={() => setViewing(true)} className="w-full -rotate-1" />
              <p className="text-center text-xs text-muted-foreground">
                Certificate of Incorporation
                <br />
                Issued {company.incorporated}
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
