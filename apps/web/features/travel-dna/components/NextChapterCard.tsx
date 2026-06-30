import Image from "next/image";
import { NextChapter } from "../types";

interface Props {
  chapter: NextChapter;
}

export function NextChapterCard({ chapter }: Props) {
  return (
    <div className="group">
      <div className="relative h-[520px] overflow-hidden rounded-[40px]">
        <Image
          src={chapter.image}
          alt={chapter.destination}
          fill
          className="object-cover transition duration-700 group-hover:scale-105"
        />
      </div>

      <h3 className="mt-6 text-3xl font-bold">{chapter.destination}</h3>

      <p className="mt-5 text-lg leading-9 text-muted-foreground">
        {chapter.reason}
      </p>
    </div>
  );
}
