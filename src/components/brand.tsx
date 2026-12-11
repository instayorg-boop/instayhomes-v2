import coralHeartDoorIcon from "@/assets/coral-heart-door-icon.png";
import { motion, useReducedMotion } from "motion/react";

/**
 * The logo, used by the header, the menu, the footer, the search sidebar, login and the admin.
 */
export function Brand({
  size = "default",
  wordmarkClassName = "",
  pulseMark = false,
}: {
  size?: "default" | "large";
  wordmarkClassName?: string;
  pulseMark?: boolean;
}) {
  const large = size === "large";
  const reduceMotion = useReducedMotion();
  return (
    <span
      role="img"
      aria-label="Instay Homes"
      className={`flex shrink-0 items-center ${large ? "h-12 gap-1" : "h-10 gap-2"}`}
    >
      <motion.img
        src={coralHeartDoorIcon}
        alt=""
        className={large ? "h-12 w-auto" : "h-10 w-auto"}
        {...(pulseMark && !reduceMotion
          ? {
              animate: { scale: [1, 1.08, 1] },
              transition: { duration: 1.4, repeat: Infinity, ease: "easeInOut" },
            }
          : {})}
      />
      <span
        className={`type-heading ${large ? "text-2xl! leading-8! tracking-tight!" : ""} ${wordmarkClassName}`}
      >
        Instay Homes
      </span>
    </span>
  );
}
