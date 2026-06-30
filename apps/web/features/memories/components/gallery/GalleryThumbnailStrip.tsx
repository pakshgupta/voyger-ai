import Image from "next/image";

import type { MemoryBookGalleryImage } from "../../types";

interface GalleryThumbnailStripProps {
  images: MemoryBookGalleryImage[];

  current: number;

  onSelect: (index: number) => void;
}

export function GalleryThumbnailStrip({
  images,
  current,
  onSelect,
}: GalleryThumbnailStripProps) {
  return (
    <div className="mt-8 flex justify-center">
      <div className="flex max-w-full gap-3 overflow-x-auto rounded-full bg-black/30 p-3 backdrop-blur">
        {images.map((image, index) => (
          <button
            key={image.id}
            onClick={() => onSelect(index)}
            className={`relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-2xl transition-all duration-300 ${
              current === index
                ? "ring-4 ring-white scale-105"
                : "opacity-60 hover:opacity-100"
            }`}
          >
            <Image
              src={image.image}
              alt={image.caption}
              fill
              className="object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
