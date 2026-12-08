import { Link } from "@tanstack/react-router";
import type { Guide } from "@/lib/guides-content";

/** A guide as a list row: text on the left, a small photo on the right. */
export function GuideRow({ guide }: { guide: Guide }) {
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: guide.slug }}
      className="group flex items-start gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted focus-visible:-outline-offset-2!"
    >
      <div className="min-w-0 flex-1">
        <span className="text-xs font-medium text-primary">{guide.category}</span>
        <h3 className="mt-0.5 line-clamp-2 font-sans text-sm font-medium tracking-normal wrap-anywhere">
          {guide.title}
        </h3>
        <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
          {guide.minutes} min read
        </p>
      </div>
      {guide.image && (
        <img
          src={guide.image}
          alt=""
          className="size-16 shrink-0 rounded-lg bg-muted object-cover"
        />
      )}
    </Link>
  );
}
