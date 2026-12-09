import coralHeartDoorIcon from "@/assets/coral-heart-door-icon.png";

/**
 * The logo, used by the header, the menu, the footer, the search sidebar, login and the admin.
 */
export function Brand({ size = "default" }: { size?: "default" | "large" }) {
  const large = size === "large";
  return (
    <span
      role="img"
      aria-label="Instayhomes"
      className={`flex shrink-0 items-center ${large ? "h-12 gap-1" : "h-10 gap-2"}`}
    >
      <img src={coralHeartDoorIcon} alt="" className={large ? "h-12 w-auto" : "h-10 w-auto"} />
      <span className={`type-heading ${large ? "text-2xl! leading-8! tracking-tight!" : ""}`}>
        Instayhomes
      </span>
    </span>
  );
}
