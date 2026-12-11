// Inline marks inside blog text: **bold** and [words](address). Pure and browser-safe, so the
// server renders the same article the browser does. Anything that is not a well-formed mark stays
// plain text, and only site addresses ("/...") and https:// links become links.

export type InlinePart =
  | { type: "text"; text: string }
  | { type: "bold"; text: string }
  | { type: "link"; text: string; href: string; external: boolean };

const MARK = /\*\*([^*\n]+?)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)/g;

/** An address that is safe to link to, or null: a path on this site, or an https:// page. */
export function safeHref(href: string): string | null {
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (/^https:\/\/[^\s/]+\.[^\s]+$/i.test(href)) return href;
  return null;
}

export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const push = (part: InlinePart) => {
    const last = parts[parts.length - 1];
    if (part.type === "text" && last?.type === "text") last.text += part.text;
    else if (part.text) parts.push(part);
  };
  let at = 0;
  for (const m of text.matchAll(MARK)) {
    const start = m.index ?? 0;
    push({ type: "text", text: text.slice(at, start) });
    if (m[1] !== undefined) push({ type: "bold", text: m[1] });
    else {
      const href = safeHref(m[3] ?? "");
      if (href)
        push({ type: "link", text: m[2] ?? "", href, external: href.startsWith("https://") });
      else push({ type: "text", text: m[2] ?? "" });
    }
    at = start + m[0].length;
  }
  push({ type: "text", text: text.slice(at) });
  return parts;
}

/** The words a reader sees, without the marks: for word counts, summaries and search text. */
export const plainText = (text: string) =>
  parseInline(text)
    .map((p) => p.text)
    .join("");
