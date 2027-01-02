// What a listing photo is called in its alt text (read by Google Images, screen readers and the
// full-screen viewer's caption). Many photos were saved under their file name ("WhatsApp Image
// 2026-12-16 at 10.35.48", "General - 01"), which says nothing, so those are replaced with a
// description made from the listing's own facts. Text a person wrote is always kept. Pure.

const MEANINGLESS = [
  /^whatsapp (image|photo|video)/i,
  /^(screenshot|gemini[_ ]generated|chatgpt image|dall)/i,
  // Camera and export names: IMG_1002, DSC0012, PXL_2026…, dg_1605
  /^[a-z]{2,5}[-_]?\d{3,}(_\w+)?( ?\(\d+\))?$/i,
  // "General - 01", "Room 3", "photo (2)"
  /^(general|room|photo|image|picture|pic|img|untitled)?[\s\-_#()]*\d*[\s()]*$/i,
  // Ids and bare numbers or dates
  /^[0-9a-f]{8}-[0-9a-f-]{27,}/i,
  /^[\d\s\-_.:()]+$/,
  /\.(jpe?g|png|webp|heic|avif)$/i,
];

/** True when the text is empty, a file name or a bare number, so it doesn't describe the photo. */
export const isFileNameAlt = (alt: string) => {
  const text = alt.trim();
  return !text || MEANINGLESS.some((pattern) => pattern.test(text));
};

/** A photo's own description, or `fallback` with its place in the set when it has none. */
export const photoAlt = (alt: string, fallback: string, index: number) =>
  isFileNameAlt(alt) ? `${fallback}, photo ${index + 1}` : alt.trim();
