"use client";

import { useMemo } from "react";

import { useMemoryInfiniteMock } from "@/hooks/useMemoryInfiniteMock";
import { GalleryView } from "./GalleryView";
import { MemorySkeleton } from "./MemorySkeleton";

export function GalleryInfinite() {
  const { data, isLoading } = useMemoryInfiniteMock();

  const years = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data],
  );

  if (isLoading) {
    return <MemorySkeleton />;
  }

  return <GalleryView years={years} />;
}
