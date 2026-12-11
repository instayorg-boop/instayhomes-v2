// One look for every person's picture on Instay: a round light grey circle with their initials
// in dark grey, or their photo when they have one that loads.
import { useState } from "react";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";

const circle =
  "inline-flex size-8 shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-[oklch(0.955_0.003_60)] text-xs font-medium text-[oklch(0.4_0_0)]";

/** Decorative: put the person's name in text next to it. Size it with `className`. */
export function InitialsAvatar({
  name,
  email,
  photo,
  className,
}: {
  name: string | null | undefined;
  email?: string | null;
  /** Link to an uploaded picture. Falls back to initials when empty or when it fails to load. */
  photo?: string | null;
  className?: string;
}) {
  const src = photo?.trim() ?? "";
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span aria-hidden className={cn(circle, className)}>
      {src && failed !== src ? (
        <img
          src={src}
          alt=""
          draggable={false}
          className="size-full object-cover"
          onError={() => setFailed(src)}
        />
      ) : (
        initials(name, email)
      )}
    </span>
  );
}
