import Image from "next/image";

import type { MemoryBookGalleryImage } from "../types";

interface MemoryGalleryProps {
  images: MemoryBookGalleryImage[];
}

export function MemoryGallery({ images }: MemoryGalleryProps) {
  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">Gallery</h2>

        <p className="mt-2 text-muted-foreground">
          Every photograph tells part of the story.
        </p>
      </div>

      <div className="columns-1 gap-6 sm:columns-2 xl:columns-3">
        {images.map((image) => (
          <div
            key={image.id}
            className="group mb-6 break-inside-avoid overflow-hidden rounded-[28px]"
          >
            <Image
              src={image.image}
              alt={image.caption}
              width={900}
              height={900}
              className="transition duration-700 group-hover:scale-105"
            />

            <div className="bg-card p-5">
              <p className="text-sm text-muted-foreground">{image.caption}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
