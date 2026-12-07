import { useEffect, useRef, useState } from "react";
import type { University } from "@/lib/universities";

const fallbackColors = [
  "bg-primary text-primary-foreground",
  "bg-foreground text-background",
  "bg-stat text-foreground",
];

/** A university's logo from its own site, or its short name when there's no logo or it fails to load. */
export function UniversityMark({
  university,
  size,
  index = 0,
}: {
  university: University;
  size: "tile" | "chip";
  index?: number;
}) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  const showLogo = university.logo && !failed;

  // A logo can fail before the page becomes interactive, when onError isn't listening yet.
  // Check once on mount so those still fall back to the short name.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setFailed(true);
  }, []);

  if (size === "chip") {
    return showLogo ? (
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-white p-1">
        <img
          ref={img}
          src={university.logo!}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="max-h-full max-w-full object-contain"
        />
      </span>
    ) : (
      <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-primary/10 px-0.5 text-[10px] font-semibold leading-none text-primary">
        <span className="truncate">{university.short}</span>
      </span>
    );
  }

  return showLogo ? (
    <span className="flex aspect-[5/3] w-full items-center justify-center rounded-lg border bg-white p-4 transition-[scale,border-color] duration-200 ease-out group-hover:border-foreground/30 group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-active:scale-[0.97] group-active:duration-100">
      <img
        ref={img}
        src={university.logo!}
        alt={`${university.name} logo`}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-[76px] w-auto max-w-full object-contain"
      />
    </span>
  ) : (
    <span
      className={`flex aspect-[5/3] w-full items-center justify-center rounded-lg font-display text-3xl tracking-wide transition-[scale,opacity] duration-200 ease-out group-hover:opacity-90 group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-active:scale-[0.97] group-active:duration-100 ${fallbackColors[index % fallbackColors.length]}`}
    >
      <span className="max-w-full truncate px-3">{university.short}</span>
    </span>
  );
}
