import { Link } from "@tanstack/react-router";
import { FileText } from "@/components/icons";
import { useEffect, useState } from "react";
import { PagePanel, TickList } from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { legalIsDraft, legalUpdated, type LegalDoc } from "@/lib/legal";

const SHORT_ID = "short-version";

/** Terms and Privacy share this page: tabs, the short version, then the sections. */
export function LegalPage({ doc, current }: { doc: LegalDoc; current: "terms" | "privacy" }) {
  const toc = [{ id: SHORT_ID, title: "The short version" }, ...doc.sections];
  const active = useActiveSection(toc.map((s) => s.id));

  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <PagePanel>
        <main>
          <div className="border-b px-4 pt-4 sm:px-6">
            <div className="mx-auto max-w-[1104px]">
              <h1 className="type-page">Legal</h1>
              <p className="mt-1 text-muted-foreground">Last updated {legalUpdated}</p>
              <div className="mt-2 flex gap-5" role="tablist">
                {(["terms", "privacy"] as const).map((tab) => (
                  <Link
                    key={tab}
                    to={tab === "terms" ? "/terms" : "/privacy"}
                    role="tab"
                    aria-selected={current === tab}
                    className={`-mb-px flex items-center border-b-2 py-2.5 font-medium transition-[color,border-color] duration-150 ease-out ${
                      current === tab
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tab === "terms" ? "Terms of use" : "Privacy policy"}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-5 sm:px-6 lg:grid-cols-[232px_minmax(0,680px)]">
            <nav
              aria-label="On this page"
              className="sticky top-[calc(var(--site-header-h,0px)+1rem)] hidden self-start lg:block"
            >
              <p className="px-3.5 pb-1 text-xs font-medium text-muted-foreground">On this page</p>
              <div className="space-y-0.5">
                {toc.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    className={`flex min-h-9 items-center rounded-lg px-3.5 py-2 font-medium leading-5 transition-[color,background-color] duration-150 ease-out focus-visible:-outline-offset-2! ${
                      active === s.id
                        ? "bg-selected font-semibold text-primary"
                        : "text-soft hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {s.title}
                  </a>
                ))}
              </div>
            </nav>

            <div className="min-w-0">
              {legalIsDraft && (
                <p className="mb-4 flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-[13px] text-muted-foreground">
                  <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
                  Draft wording for review. This page isn't final yet.
                </p>
              )}

              <section
                id={SHORT_ID}
                className="scroll-mt-[calc(var(--site-header-h,0px)+1rem)] rounded-2xl border bg-tint p-4"
              >
                <h2 className="type-title">The short version</h2>
                <TickList className="mt-3" items={doc.shortVersion} />
              </section>

              {/* Phones: the section list sits above the text instead of beside it. */}
              <nav
                aria-label="Sections"
                className="mt-4 divide-y overflow-hidden rounded-2xl border bg-card lg:hidden"
              >
                {doc.sections.map((s, i) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    className="flex min-h-11 items-center justify-between gap-3 px-4 py-2.5 transition-colors duration-150 hover:bg-muted focus-visible:-outline-offset-2! active:bg-muted"
                  >
                    <span>
                      {i + 1}. {s.title}
                    </span>
                    <span aria-hidden className="text-muted-foreground">
                      ↓
                    </span>
                  </a>
                ))}
              </nav>

              <div className="max-w-[68ch] leading-6 text-pretty">
                {doc.sections.map((s, i) => (
                  <section
                    key={s.id}
                    id={s.id}
                    className="scroll-mt-[calc(var(--site-header-h,0px)+1rem)]"
                  >
                    <h2 className="type-heading mt-8">
                      {i + 1}. {s.title}
                    </h2>
                    {s.paragraphs?.map((p) => (
                      <p key={p} className="mt-3">
                        {p}
                      </p>
                    ))}
                    {s.list && (
                      <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-muted-foreground">
                        {s.list.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </section>
                ))}
              </div>
            </div>
          </div>
        </main>
      </PagePanel>
      <SiteFooter />
    </div>
  );
}

/** The section nearest the top of the screen, for the "On this page" list. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  const key = ids.join(",");
  useEffect(() => {
    const onScroll = () => {
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 140) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return active;
}
