import { MemoryView } from "@/features/memories/types";
import { create } from "zustand";

interface MemoryStore {
  view: MemoryView;

  search: string;

  selectedYear: number | null;

  selectedCollection: string | null;

  setView: (view: MemoryView) => void;

  setSearch: (search: string) => void;

  setSelectedYear: (year: number | null) => void;

  setSelectedCollection: (collection: string | null) => void;

  resetFilters: () => void;
}

export const useMemoryStore = create<MemoryStore>((set) => ({
  view: "timeline",

  search: "",

  selectedYear: null,

  selectedCollection: null,

  setView: (view) =>
    set({
      view,
    }),

  setSearch: (search) =>
    set({
      search,
    }),

  setSelectedYear: (selectedYear) =>
    set({
      selectedYear,
    }),

  setSelectedCollection: (selectedCollection) =>
    set({
      selectedCollection,
    }),

  resetFilters: () =>
    set({
      search: "",
      selectedCollection: null,
      selectedYear: null,
    }),
}));
