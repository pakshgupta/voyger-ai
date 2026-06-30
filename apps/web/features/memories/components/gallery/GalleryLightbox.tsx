"use client";

import type { MemoryBookGalleryImage } from "../../types";
import { GalleryToolbar } from "../GalleryToolbar";

import { useGallery } from "@/hooks/useGallery";
import { useGalleryStore } from "@/store/memory/gallery.store";
import { GalleryBackdrop } from "./GalleryBackdrop";
import { GalleryCaption } from "./GalleryCaption";
import { GalleryControls } from "./GalleryControls";
import { GalleryHeader } from "./GalleryHeader";
import { GalleryThumbnailStrip } from "./GalleryThumbnailStrip";
import { GalleryViewer } from "./GalleryViewer";

interface GalleryLightboxProps {
  images: MemoryBookGalleryImage[];
}

export function GalleryLightbox({ images }: GalleryLightboxProps) {
  const { open, currentIndex, closeGallery, next, previous, setCurrent } =
    useGalleryStore();

  useGallery(images.length);

  if (!open) {
    return null;
  }

  const currentImage = images[currentIndex];

  if (!currentImage) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[100]">
      <GalleryBackdrop onClose={closeGallery} />

      <div className="relative flex h-full flex-col">
        <GalleryHeader
          current={currentIndex}
          total={images.length}
          onClose={closeGallery}
        >
          <GalleryToolbar />
        </GalleryHeader>

        <GalleryControls
          onPrevious={() => previous(images.length)}
          onNext={() => next(images.length)}
        />

        <GalleryViewer image={currentImage} />

        <GalleryCaption caption={currentImage.caption} />

        <GalleryThumbnailStrip
          images={images}
          current={currentIndex}
          onSelect={setCurrent}
        />
      </div>
    </div>
  );
}
