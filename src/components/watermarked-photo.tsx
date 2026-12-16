import coralHeartDoorIcon from "@/assets/coral-heart-door-icon.png";
import type { ComponentProps } from "react";

type WatermarkedPhotoProps = Omit<
  ComponentProps<"img">,
  "draggable" | "onContextMenu" | "onDragStart"
> & {
  frameClassName?: string;
  watermarkClassName?: string;
  /** Where the watermark sits up and down. Default: the middle of the photo. */
  watermarkTopClassName?: string;
};

export function WatermarkedPhoto({
  className = "",
  frameClassName = "relative block size-full",
  watermarkClassName = "size-10 sm:size-12",
  watermarkTopClassName = "top-1/2",
  ...imageProps
}: WatermarkedPhotoProps) {
  return (
    <div
      className={`select-none ${frameClassName}`}
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
    >
      <img {...imageProps} draggable={false} className={className} />
      <span
        aria-hidden
        className={`pointer-events-none absolute left-1/2 ${watermarkTopClassName} z-10 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap opacity-35`}
      >
        <img
          src={coralHeartDoorIcon}
          alt=""
          aria-hidden
          draggable={false}
          className={`shrink-0 object-contain ${watermarkClassName}`}
        />
        <span className="font-display text-xs font-semibold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] sm:text-sm">
          Instayhomes
        </span>
      </span>
    </div>
  );
}
