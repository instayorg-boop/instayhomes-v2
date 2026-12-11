/**
 * Up to two capital letters for a person's avatar: first and last word of the name
 * ("John Doe" → "JD", "Mary Anne Banda" → "MB", "Chanda" → "C"). With no name it uses the
 * email's part before the @ ("john.doe@…" → "JD"), and "?" when there's nothing to go on.
 */
export function initials(name: string | null | undefined, email?: string | null): string {
  const fromWords = (words: string[]) => {
    const first = words[0];
    const last = words.length > 1 ? words[words.length - 1] : undefined;
    return [first, last]
      .filter((w): w is string => !!w)
      .map((w) => Array.from(w)[0]!.toLocaleUpperCase())
      .join("");
  };
  const nameWords = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (nameWords.length) return fromWords(nameWords);
  const local = (email ?? "").trim().split("@")[0] ?? "";
  const emailWords = local.split(/[._\-+\d]+/).filter(Boolean);
  if (emailWords.length) return fromWords(emailWords);
  return "?";
}
