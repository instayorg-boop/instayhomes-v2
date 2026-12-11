// A person's picture, the same everywhere on Instay: their DiceBear "Notionists" avatar.
import { createAvatar } from "@dicebear/core";
import { notionists } from "@dicebear/collection";
import { useMemo } from "react";

/**
 * Each person's own illustrated avatar (DiceBear "Notionists"), drawn in the browser from their
 * email: the same email always gives the same picture, and nothing is sent to another service.
 * Without a seed it falls back to the first letter of the name.
 */
export function Avatar({
  name,
  seed,
  className = "",
}: {
  name: string;
  seed?: string;
  className?: string;
}) {
  const src = useMemo(
    () =>
      seed
        ? createAvatar(notionists, {
            seed: seed.trim().toLowerCase(),
            backgroundColor: ["ffd5dc", "ffdfbf", "c0aede", "d1d4f9", "b6e3f4", "c1f0dc"],
            backgroundType: ["solid"],
          }).toDataUri()
        : null,
    [seed],
  );
  if (src) {
    return (
      <span className={`flex shrink-0 overflow-hidden rounded-full bg-muted ${className}`}>
        <img src={src} alt="" className="size-full" draggable={false} />
      </span>
    );
  }
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-foreground font-semibold text-background ${className}`}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
