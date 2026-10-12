import type { ReactNode } from "react";

/** **bold** only. Everything else stays literal text, so nothing can inject markup. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*\n]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i} className="font-semibold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  );
}

const BULLET = /^\s*[-•*]\s+/;
const NUMBERED = /^\s*\d+[.)]\s+/;

/**
 * A deliberately small renderer for assistant replies: paragraphs, bullet and
 * numbered lists, and bold. No HTML is ever interpreted.
 */
export function RichText({ text }: { text: string }) {
  const blocks = text.trim().split(/\n{2,}/);

  return (
    <div className="space-y-3">
      {blocks.map((block, i) => {
        const lines = block.split("\n");

        if (lines.every((l) => BULLET.test(l))) {
          return (
            <ul
              key={i}
              className="list-disc space-y-1 pl-5 marker:text-sunset-500"
            >
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(BULLET, ""))}</li>
              ))}
            </ul>
          );
        }

        if (lines.every((l) => NUMBERED.test(l))) {
          return (
            <ol
              key={i}
              className="list-decimal space-y-1 pl-5 marker:font-semibold marker:text-ocean-700"
            >
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(NUMBERED, ""))}</li>
              ))}
            </ol>
          );
        }

        return (
          <p key={i} className="whitespace-pre-line">
            {inline(block)}
          </p>
        );
      })}
    </div>
  );
}
