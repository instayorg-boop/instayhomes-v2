import house from "@/assets/logo-house.png";
import wordmark from "@/assets/logo-wordmark.png";

/**
 * The logo, used by the header, the menu, the footer, the search sidebar, login and the admin.
 * The house keeps its red; the lettering is a mask filled with the surrounding text colour, so it
 * is dark on light surfaces and white over photos.
 */
export function Brand() {
  const mask = `url("${wordmark}") center / 100% 100% no-repeat`;
  return (
    <span role="img" aria-label="Instayhomes" className="relative block aspect-[276/103] h-10">
      <img src={house} alt="" className="absolute inset-0 size-full" />
      <span className="absolute inset-0 bg-current" style={{ mask, WebkitMask: mask }} />
    </span>
  );
}
