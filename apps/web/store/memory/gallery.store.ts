import { create } from "zustand";

interface GalleryStore {
  open: boolean;

  currentIndex: number;

  openGallery: (index: number) => void;

  closeGallery: () => void;

  next: (total: number) => void;

  previous: (total: number) => void;

  setCurrent: (index: number) => void;
}

export const useGalleryStore = create<GalleryStore>((set, get) => ({
  open: false,

  currentIndex: 0,

  openGallery(index) {
    set({
      open: true,
      currentIndex: index,
    });
  },

  closeGallery() {
    set({
      open: false,
    });
  },

  next(total) {
    const current = get().currentIndex;

    set({
      currentIndex: (current + 1) % total,
    });
  },

  previous(total) {
    const current = get().currentIndex;

    set({
      currentIndex: current === 0 ? total - 1 : current - 1,
    });
  },

  setCurrent(index) {
    set({
      currentIndex: index,
    });
  },
}));
