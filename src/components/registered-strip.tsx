// A thin strip at the very top of every student page: we're a registered company, and here's
// how to check. It scrolls away with the page so it never covers anything.
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { VerifiedIcon } from "@/components/verified-badge";
import { company } from "@/lib/company";

export function RegisteredStrip() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  if (path.startsWith("/admin")) return null;
  return (
    <Link
      to="/about"
      hash="registration"
      className="group flex items-center justify-center gap-1.5 bg-neutral-950 px-4 py-1.5 text-[12px] font-medium text-white/85 hover:text-white md:text-[13px]"
    >
      <VerifiedIcon className="size-3.5 shrink-0" />
      <span className="truncate">
        <span className="hidden sm:inline">{company.legalName} · </span>Registered with PACRA · No. {company.registrationNumber}
      </span>
      <span className="flex shrink-0 items-center font-semibold text-white underline-offset-2 group-hover:underline">
        Check us <ChevronRight className="size-3.5" />
      </span>
    </Link>
  );
}
