import { NextChapter } from "../types";
import { NextChapterCard } from "./NextChapterCard";

interface Props {
  chapters: NextChapter[];
}

export function NextChapters({ chapters }: Props) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-32">
      <div className="mb-20">
        <div className="uppercase tracking-[0.35em] text-sm text-muted-foreground">
          Next Chapters
        </div>

        <h2 className="mt-6 text-6xl font-bold">
          Where your story could go next.
        </h2>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        {chapters.map((chapter) => (
          <NextChapterCard key={chapter.id} chapter={chapter} />
        ))}
      </div>
    </section>
  );
}
