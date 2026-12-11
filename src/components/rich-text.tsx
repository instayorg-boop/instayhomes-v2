import { Fragment } from "react";
import { parseInline } from "@/lib/inline-text";

const linkClass =
  "font-medium text-primary underline underline-offset-4 decoration-primary/40 hover:decoration-primary";

/** A line of blog text with its **bold** and [link](address) marks shown. */
export function RichText({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((part, i) => {
        if (part.type === "bold")
          return (
            <strong key={i} className="font-semibold">
              {part.text}
            </strong>
          );
        if (part.type === "link")
          return part.external ? (
            <a
              key={i}
              href={part.href}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              {part.text}
            </a>
          ) : (
            <a key={i} href={part.href} className={linkClass}>
              {part.text}
            </a>
          );
        return <Fragment key={i}>{part.text}</Fragment>;
      })}
    </>
  );
}
