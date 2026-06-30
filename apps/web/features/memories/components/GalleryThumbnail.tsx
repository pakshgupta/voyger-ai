import Image from "next/image";

import { useGalleryStore } from "@/store/memory/gallery.store";
import type { MemoryBookGalleryImage } from "../types";

interface Props {
  image: MemoryBookGalleryImage;

  index: number;
}

export function GalleryThumbnail({ image, index }: Props) {
  const openGallery = useGalleryStore((state) => state.openGallery);

  return (
    <button
      onClick={() => openGallery(index)}
      className="group mb-6 block w-full break-inside-avoid overflow-hidden rounded-[24px]"
    >
      <Image
        src={image.image}
        alt={image.caption}
        width={800}
        height={800}
        className="transition duration-700 group-hover:scale-105"
      />
    </button>
  );
}
