import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

/**
 * A small "Why pay first?" link to /why-we-charge. Used only where students decide whether to
 * pay (listing contact area, payment screen, pricing, Money-back Promise), so the site doesn't
 * read as defensive everywhere else.
 */
export function WhyPayLink({
  className,
  label = "Why pay first?",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <Link
      to="/why-we-charge"
      className={cn(
        "font-medium text-primary underline underline-offset-4 hover:decoration-2",
        className,
      )}
    >
      {label}
    </Link>
  );
}
