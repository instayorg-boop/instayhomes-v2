import { Link, useNavigate } from "@tanstack/react-router";
import { Menu } from "@/components/icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { AccountMenu } from "@/components/account-menu";
import { Brand } from "@/components/brand";
import { button } from "@/components/calm-ui";
import { MobileMenu } from "@/components/mobile-menu";
import { goToHowItWorks } from "@/lib/how-it-works";

const navItems = ["How it works", "Pricing", "Blog", "Help", "About"];
/** Each menu item's real address, so crawlers (and a middle-click) follow it; taps navigate in-app. */
const navHref: Record<string, string> = {
  "How it works": "/#how-it-works",
  Pricing: "/pricing",
  Blog: "/blog",
  Help: "/help",
  About: "/about",
};

/**
 * The site header stays fixed at the top on every page, directly on the page colour with no fill of
 * its own or border; the content sits below it in a panel (see PagePanel).
 *
 * `overlay` is for the home page on phones: at the very top the header is see-through over the
 * hero photo, and turns solid once you scroll.
 */
export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const [atTop, setAtTop] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  // The registration strip is pinned above the header on every page (none on admin pages), so
  // the header always sits just below it.
  const [stripOffset, setStripOffset] = useState(0);
  const headerRef = useRef<HTMLElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => {
      setAtTop(window.scrollY < 10);
      setStripOffset(document.getElementById("registered-strip")?.offsetHeight ?? 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // The strips change height without a scroll (the opening-day countdown comes and goes).
    const strip = document.getElementById("registered-strip");
    const observer =
      strip && typeof ResizeObserver !== "undefined" ? new ResizeObserver(onScroll) : null;
    if (strip) observer?.observe(strip);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      observer?.disconnect();
    };
  }, []);

  // Sticky page elements always sit below the fixed header and registration strip.
  useEffect(() => {
    const root = document.documentElement;
    const update = () =>
      root.style.setProperty(
        "--site-header-h",
        // The strip never hides, so sticky parts always stay below it.
        `${(headerRef.current?.offsetHeight ?? 0) + stripOffset}px`,
      );
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [stripOffset]);
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty("--site-header-h");
    },
    [],
  );

  const clear = overlay && atTop;
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const navClick = (event: React.MouseEvent, item: string) => {
    event.preventDefault();
    setMenuOpen(false);
    if (item === "How it works") goToHowItWorks(navigate);
    else if (item === "Help") void navigate({ to: "/help" });
    else if (item === "Blog") void navigate({ to: "/blog" });
    else if (item === "Pricing") void navigate({ to: "/pricing" });
    else if (item === "About") void navigate({ to: "/about" });
    else if (item === "I'm a landlord") void navigate({ to: "/landlords" });
  };

  return (
    <>
      <header
        ref={headerRef}
        style={{ top: stripOffset }}
        className={`fixed inset-x-0 top-0 z-40 bg-page transition-[background-color,color] duration-300 ${clear ? "max-md:bg-transparent max-md:text-white" : ""}`}
      >
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" aria-label="Instay Homes home" className="rounded-lg">
            <Brand />
          </Link>
          <nav aria-label="Main navigation" className="flex items-center gap-1 font-medium">
            {navItems.map((item) => (
              <a
                key={item}
                href={navHref[item] ?? "/"}
                onClick={(event) => navClick(event, item)}
                className={`hidden h-9 items-center rounded-lg px-3 text-soft transition-colors duration-150 hover:bg-muted hover:text-foreground ${item === "About" ? "lg:flex" : "md:flex"}`}
              >
                {item}
              </a>
            ))}
            <AccountMenu />
            <Link to="/landlords" className={`${button.outline} ml-1 max-sm:hidden`}>
              I&apos;m a landlord
            </Link>
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMenuOpen(true)}
              className={`${button.icon} ml-1 md:hidden ${clear ? "max-md:border-transparent max-md:bg-black/45" : ""}`}
            >
              <Menu className="size-4" />
            </button>
          </nav>
        </div>
      </header>
      {/* Keeps page content clear of the fixed header. */}
      <div aria-hidden className={overlay ? "hidden h-14 md:block" : "h-14"} />

      <MobileMenu open={menuOpen} items={navItems} onClose={closeMenu} onNavigate={navClick} />
    </>
  );
}
