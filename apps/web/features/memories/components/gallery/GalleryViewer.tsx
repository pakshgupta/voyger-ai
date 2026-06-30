import Image from "next/image";

import type { MemoryBookGalleryImage } from "../../types";

interface GalleryViewerProps {
  image: MemoryBookGalleryImage;
}

export function GalleryViewer({ image }: GalleryViewerProps) {
  return (
    <div className="flex flex-1 items-center justify-center px-24 py-24">
      <div className="relative h-full max-h-[80vh] w-full max-w-6xl overflow-hidden rounded-[32px]">
        <Image
          src={image.image}
          alt={image.caption}
          fill
          priority
          className="object-contain"
        />
      </div>
    </div>
  );
}
