"use client";

import { useGalleryStore } from "@/store/memory/gallery.store";
import { useEffect } from "react";

export function useGallery(total: number) {
  const { open, closeGallery, next, previous } = useGalleryStore();

  useEffect(() => {
    function listener(event: KeyboardEvent) {
      if (!open) return;

      switch (event.key) {
        case "Escape":
          closeGallery();
          break;

        case "ArrowRight":
          next(total);
          break;

        case "ArrowLeft":
          previous(total);
          break;
      }
    }

    window.addEventListener("keydown", listener);

    return () => window.removeEventListener("keydown", listener);
  }, [open, total, next, previous, closeGallery]);
}
