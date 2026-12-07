import { Link, useNavigate } from "@tanstack/react-router";
import { Globe } from "lucide-react";
import type { ReactNode } from "react";
import { registrationLine } from "@/lib/company";
import { TenantProtectionLink } from "@/components/tenant-protection";
import { goToHowItWorks } from "@/lib/how-it-works";

/** Footer labels that have a page. Everything else is still a placeholder link. */
const pages: Record<string, "/about" | "/help" | "/blog" | "/terms" | "/privacy" | "/landlords"> = {
  About: "/about",
  "About us": "/about",
  Help: "/help",
  "Help centre": "/help",
  "Help Center": "/help",
  "Contact us": "/help",
  Blog: "/blog",
  Guides: "/blog",
  "Rental guides": "/blog",
  Terms: "/terms",
  "Terms of use": "/terms",
  Privacy: "/privacy",
  "Privacy policy": "/privacy",
  "List your property": "/landlords",
  "I'm a landlord": "/landlords",
};

/** A footer link by its label: a real page when there is one, otherwise "#". */
export function FooterLink({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children?: ReactNode;
}) {
  const text = children ?? label;
  if (label === "Pricing") {
    return (
      <Link to="/pricing" className={className}>
        {text}
      </Link>
    );
  }
  if (label === "Money-back Promise") {
    return <TenantProtectionLink className={className ?? ""}>{text}</TenantProtectionLink>;
  }
  if (label === "How it works") {
    return <HowItWorksLink className={className}>{text}</HowItWorksLink>;
  }
  const to = pages[label];
  if (to) {
    return (
      <Link to={to} className={className}>
        {text}
      </Link>
    );
  }
  return (
    <a href="#" className={className}>
      {text}
    </a>
  );
}

function HowItWorksLink({
  className,
  children,
}: {
  className?: string | undefined;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <a
      href="/#how-it-works"
      onClick={(event) => {
        event.preventDefault();
        goToHowItWorks(navigate);
      }}
      className={className}
    >
      {children}
    </a>
  );
}

/** The site footer, the same on every page. */
export function SiteFooter() {
  return (
    <footer className="mt-8 md:mt-12">
      <div className="mx-auto max-w-7xl px-5 pb-8 pt-10 sm:px-12 md:pt-12">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-5 md:gap-10">
          <div className="col-span-2">
            <span className="font-display text-2xl tracking-wide text-primary">INSTAYHOMES</span>
            <p className="mt-2 max-w-xs text-sm text-muted-foreground md:text-[15px]">
              Student accommodation near universities in Zambia: hostels, boarding houses and
              apartments.
            </p>
          </div>
          {[
            ["Instayhomes", ["About", "Blog", "Terms", "Privacy"]],
            ["Students", ["How it works", "Pricing", "Help", "Contact us"]],
            ["Landlords", ["List your property", "Rental guides"]],
          ].map(([h, l]) => (
            <div key={h as string}>
              <p className="text-sm font-semibold md:text-[15px]">{h}</p>
              {(l as string[]).map((x) => (
                <FooterLink
                  key={x}
                  label={x}
                  className="mt-2 block text-sm text-muted-foreground hover:text-foreground hover:underline md:mt-2.5 md:text-[15px]"
                />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap justify-between gap-3 border-t pt-5 text-[13px] text-muted-foreground md:mt-10 md:pt-6 md:text-sm">
          <span>
            © {new Date().getFullYear()} {registrationLine} · Made in Lusaka
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Globe className="size-4" /> English
          </span>
        </div>
      </div>
    </footer>
  );
}
