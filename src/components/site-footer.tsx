import { Link, useNavigate } from "@tanstack/react-router";
import { Globe } from "@/components/icons";
import { Brand } from "@/components/brand";
import type { ReactNode } from "react";
import { registrationLine } from "@/lib/company";
import { TenantProtectionLink } from "@/components/tenant-protection";
import { goToHowItWorks } from "@/lib/how-it-works";

/** Footer labels that have a page. Everything else is still a placeholder link. */
const pages: Record<
  string,
  "/about" | "/help" | "/contact" | "/blog" | "/terms" | "/privacy" | "/landlords"
> = {
  About: "/about",
  "About us": "/about",
  Help: "/help",
  "Help centre": "/help",
  "Help Center": "/help",
  "Contact us": "/contact",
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

/** The site footer, the same on every page. It sits on the page colour, under the content panel. */
export function SiteFooter() {
  return (
    <footer>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-2 gap-5 md:grid-cols-5">
          <div className="col-span-2">
            <Brand />
            <p className="mt-2 max-w-xs text-[13px] text-muted-foreground">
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
              <p className="type-subtitle">{h}</p>
              <div className="mt-2">
                {(l as string[]).map((x) => (
                  <FooterLink
                    key={x}
                    label={x}
                    className="block w-fit rounded-md py-1 text-muted-foreground underline-offset-4 transition-colors duration-150 hover:text-primary hover:underline"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap justify-between gap-3 border-t pt-4 text-xs text-muted-foreground">
          <span className="tabular-nums">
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
