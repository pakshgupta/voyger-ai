import Image from "next/image";

import type { InspirationImage } from "../types";

interface InspirationBoardProps {
  images: InspirationImage[];
}

export function InspirationBoard({ images }: InspirationBoardProps) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-28">
      <div className="mb-16">
        <div className="text-sm uppercase tracking-[0.35em] text-muted-foreground">
          Inspiration
        </div>

        <h2 className="mt-5 text-6xl font-bold">Imagine the moments.</h2>

        <p className="mt-6 max-w-2xl text-xl leading-9 text-muted-foreground">
          Before planning begins, picture how this journey might feel.
        </p>
      </div>

      <div className="columns-1 gap-6 md:columns-2 xl:columns-3">
        {images.map((image, index) => (
          <div
            key={image.id}
            className={`mb-6 break-inside-avoid ${
              index % 3 === 1 ? "mt-16" : ""
            }`}
          >
            <div className="overflow-hidden rounded-[40px]">
              <Image
                src={image.image}
                alt={image.title}
                className="w-full object-cover transition duration-700 hover:scale-105"
              />
            </div>

            <h3 className="mt-5 text-2xl font-semibold">{image.title}</h3>
          </div>
        ))}
      </div>
    </section>
  );
}
