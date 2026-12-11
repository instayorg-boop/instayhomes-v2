import { socialLinks } from "@/lib/seo";
import { Link, useNavigate } from "@tanstack/react-router";
import { Globe } from "@/components/icons";
import { Brand } from "@/components/brand";
import type { ReactNode } from "react";
import { registrationLine } from "@/lib/company";
import { goToHowItWorks } from "@/lib/how-it-works";
import { useUniversities, type University } from "@/lib/universities";

/** Footer labels that have a page. A label without one shows as plain text, never a dead link. */
const pages: Record<
  string,
  | "/about"
  | "/help"
  | "/contact"
  | "/blog"
  | "/terms"
  | "/privacy"
  | "/landlords"
  | "/money-back"
  | "/universities"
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
  "Money-back Promise": "/money-back",
  Universities: "/universities",
  "List your property": "/landlords",
  "I'm a landlord": "/landlords",
  "Parents & family": "/help",
  "University teams": "/contact",
  "Just exploring": "/about",
};

/** A footer link by its label: a real page when there is one, otherwise plain text. */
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
  return <span className={className}>{text}</span>;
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

const socialPath: Record<string, { label: string; d: string }> = {
  facebook: {
    label: "Facebook",
    d: "M24 12.07C24 5.44 18.63.07 12 .07S0 5.44 0 12.07c0 5.99 4.39 10.95 10.13 11.85v-8.38H7.08v-3.47h3.05V9.43c0-3.01 1.79-4.67 4.53-4.67 1.31 0 2.69.23 2.69.23v2.95h-1.51c-1.49 0-1.96.93-1.96 1.87v2.25h3.33l-.53 3.47h-2.8v8.38C19.61 23.03 24 18.06 24 12.07z",
  },
  tiktok: {
    label: "TikTok",
    d: "M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z",
  },
};

/** Round icon links to the brand's profiles. Renders nothing until at least one is set. */
export function SocialLinks() {
  const links = socialLinks();
  if (links.length === 0) return null;
  return (
    <div className="mt-1.5 flex gap-1">
      {links.map(([name, url]) => (
        <a
          key={name}
          href={url}
          target="_blank"
          rel="noopener noreferrer me"
          aria-label={`Instay Homes on ${socialPath[name]?.label ?? name}`}
          className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-primary md:size-9"
        >
          {name === "instagram" ? (
            <svg
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
              <path d={socialPath[name]?.d ?? ""} />
            </svg>
          )}
        </a>
      ))}
    </div>
  );
}

const footerLink =
  "block w-fit rounded-md py-1 text-muted-foreground underline-offset-4 transition-colors duration-150 hover:text-primary hover:underline";

/**
 * The site footer, the same on every page. It sits on the page colour, under the content panel.
 * Pages that read the universities on the server pass them in, so the university links are in the
 * first HTML for crawlers; elsewhere the column fills in once the browser has the list.
 */
export function SiteFooter({ universities }: { universities?: readonly University[] | null }) {
  const live = useUniversities();
  const unis = live.length > 0 ? live : (universities ?? []);
  return (
    <footer>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div
          className={`grid grid-cols-2 gap-5 md:grid-cols-4 ${unis.length > 0 ? "lg:grid-cols-7" : "lg:grid-cols-6"}`}
        >
          <div className="col-span-2">
            <Brand />
            <p className="mt-2 max-w-xs text-[13px] text-muted-foreground">
              Student accommodation near universities in Zambia: hostels, boarding houses and
              apartments.
            </p>
            <SocialLinks />
          </div>
          {[
            ["Instay Homes", ["About", "Blog", "Terms", "Privacy"]],
            ["Students", ["How it works", "Pricing", "Universities", "Help"]],
            ["Landlords", ["List your property", "Rental guides"]],
            ["Visitors", ["Parents & family", "University teams", "Just exploring"]],
          ].map(([h, l]) => (
            <div key={h as string}>
              <p className="type-subtitle">{h}</p>
              <div className="mt-2">
                {(l as string[]).map((x) => (
                  <FooterLink key={x} label={x} className={footerLink} />
                ))}
              </div>
            </div>
          ))}
          {unis.length > 0 && (
            <nav aria-labelledby="footer-universities">
              <p id="footer-universities" className="type-subtitle">
                Student accommodation near
              </p>
              <div className="mt-2">
                {unis.map((uni) => (
                  <Link
                    key={uni.id}
                    to="/search"
                    search={{ university: uni.id }}
                    title={`Student accommodation near ${uni.name}`}
                    className={footerLink}
                  >
                    {uni.short}
                  </Link>
                ))}
                <Link to="/universities" className={footerLink}>
                  All universities
                </Link>
              </div>
            </nav>
          )}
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
