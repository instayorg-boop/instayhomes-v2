// The 404 page: a closed room door with "404" as its room number. The number plate swings
// gently on its nail (once you arrive, and again on hover); reduced motion keeps it still.
import { Link } from "@tanstack/react-router";
import { ArrowRight, Search } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { useUniversities } from "@/lib/universities";

const press =
  "transition-[scale,background-color,border-color] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97]";

export function NotFoundPage() {
  const universities = useUniversities();
  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto grid max-w-5xl items-center gap-6 px-5 pb-14 pt-6 sm:px-12 md:pt-10 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-16 lg:py-12">
        <Door />

        <div className="text-center lg:text-left">
          <p className="text-sm font-medium text-primary">Error 404</p>
          <h1 className="mt-2 text-balance text-[30px] font-medium leading-[1.05] tracking-[-0.045em] sm:text-[40px] lg:text-[48px]">
            This room doesn&apos;t exist
          </h1>
          <p className="mx-auto mt-3 max-w-md text-pretty text-[15px] leading-relaxed text-muted-foreground lg:mx-0 lg:text-[17px]">
            We knocked, but there&apos;s nobody home. The link may be old, or the listing has been
            taken down. Let&apos;s find you a real one.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <Link
              to="/search"
              className={`inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90 sm:px-6 ${press}`}
            >
              <Search className="size-4" /> Find a room
            </Link>
            <Link
              to="/"
              className={`inline-flex min-h-12 items-center rounded-full border px-5 font-medium hover:bg-muted sm:px-6 ${press}`}
            >
              Back to home
            </Link>
          </div>

          {universities.length > 0 && (
            <div className="mt-7 border-t pt-5">
              <p className="text-sm text-muted-foreground">Or go straight to homes near</p>
              <ul className="mt-3 flex flex-wrap justify-center gap-2 lg:justify-start">
                {universities.slice(0, 6).map((uni, i) => (
                  <li key={uni.id} className={i >= 4 ? "hidden sm:block" : undefined}>
                    <Link
                      to="/search"
                      search={{ university: uni.id }}
                      className={`group inline-flex min-h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-medium hover:bg-foreground/10 ${press}`}
                    >
                      {uni.short}
                      <ArrowRight className="size-3.5 -translate-x-0.5 opacity-50 transition-[translate,opacity] duration-150 ease-out group-hover:translate-x-0 group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

/** A closed door with a swinging "404" number plate and a little welcome mat, straight on the page. */
function Door() {
  return (
    <div className="group mx-auto w-[128px] sm:w-[160px] lg:w-[230px]">
      <svg
        viewBox="70 54 260 400"
        role="img"
        aria-label="A closed door with the room number 404"
        className="h-auto w-full"
      >
        {/* Door frame */}
        <rect x="100" y="60" width="200" height="360" rx="14" className="fill-foreground/10" />
        {/* Door */}
        <rect x="114" y="74" width="172" height="346" rx="8" className="fill-primary" />
        {/* Panels */}
        <rect
          x="136"
          y="100"
          width="128"
          height="120"
          rx="6"
          className="fill-none stroke-white/25"
          strokeWidth="3"
        />
        <rect
          x="136"
          y="244"
          width="128"
          height="150"
          rx="6"
          className="fill-none stroke-white/25"
          strokeWidth="3"
        />
        {/* Handle */}
        <circle cx="262" cy="252" r="9" className="fill-white" />
        <rect x="248" y="248" width="22" height="8" rx="4" className="fill-white" />
        {/* Keyhole */}
        <circle cx="262" cy="282" r="3.5" className="fill-foreground/40" />
        {/* Floor and mat */}
        <rect x="76" y="420" width="248" height="4" rx="2" className="fill-foreground/10" />
        <rect x="128" y="428" width="144" height="22" rx="6" className="fill-foreground/80" />
        <text
          x="200"
          y="444"
          textAnchor="middle"
          className="fill-background text-[11px] font-medium tracking-[0.2em]"
        >
          NOT HERE
        </text>
        {/* Number plate, hanging from a nail and swinging gently */}
        <circle cx="200" cy="126" r="4" className="fill-white" />
        <g className="origin-[200px_126px] animate-[plate-swing_2.4s_cubic-bezier(0.37,0,0.63,1)_1] group-hover:animate-[plate-swing_1.8s_cubic-bezier(0.37,0,0.63,1)_1] motion-reduce:animate-none">
          <line x1="200" y1="126" x2="174" y2="150" className="stroke-white/80" strokeWidth="2" />
          <line x1="200" y1="126" x2="226" y2="150" className="stroke-white/80" strokeWidth="2" />
          <rect x="160" y="148" width="80" height="44" rx="8" className="fill-white" />
          <text
            x="200"
            y="179"
            textAnchor="middle"
            className="fill-foreground text-[26px] font-medium tracking-[-0.02em]"
          >
            404
          </text>
        </g>
      </svg>
      <style>{`@keyframes plate-swing { 0% { rotate: 0deg } 15% { rotate: 9deg } 35% { rotate: -6deg } 55% { rotate: 3.5deg } 75% { rotate: -1.5deg } 100% { rotate: 0deg } }`}</style>
    </div>
  );
}
