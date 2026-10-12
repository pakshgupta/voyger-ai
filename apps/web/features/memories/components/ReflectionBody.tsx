import { Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import { moodLabel } from "../lib/memories";
import type { ReflectionDraft } from "../types";

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;

  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-ink-soft marker:text-lagoon-500">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** The content of a reflection: used for drafts and for saved ones. */
export function ReflectionBody({
  reflection,
  rating,
}: {
  reflection: ReflectionDraft;
  rating?: number | null;
}) {
  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="fresh">{moodLabel(reflection.mood)}</Badge>
          {rating ? (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-gold-700">
              <Star className="size-4 fill-gold text-gold" aria-hidden />
              {rating}/5
              <span className="sr-only"> rating</span>
            </span>
          ) : null}
        </div>

        <h2 className="heading-3 mt-2">{reflection.title}</h2>
        <p className="mt-1.5 whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink-soft">
          {reflection.summary}
        </p>
      </div>

      <List title="Highlights" items={reflection.highlights} />
      <List title="What I noticed" items={reflection.observations} />
      <List title="For next time" items={reflection.recommendations} />
    </div>
  );
}
