"use client";

import { GalleryThumbnail } from "./GalleryThumbnail";
import { GalleryLightbox } from "./gallery/GalleryLightbox";

import type { MemoryBookGalleryImage } from "../types";

interface MemoryGalleryProps {
  images: MemoryBookGalleryImage[];
}

export function MemoryGallery({ images }: MemoryGalleryProps) {
  return (
    <>
      <section className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold">Gallery</h2>

          <p className="mt-2 text-muted-foreground">
            Every photograph tells part of the story.
          </p>
        </div>

        <div className="columns-1 gap-6 sm:columns-2 xl:columns-3">
          {images.map((image, index) => (
            <GalleryThumbnail key={image.id} image={image} index={index} />
          ))}
        </div>
      </section>

      <GalleryLightbox images={images} />
    </>
  );
}
