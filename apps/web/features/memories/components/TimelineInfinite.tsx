"use client";

import { useMemo, useRef } from "react";

import { InfiniteLoader } from "@/components/core/InfiniteLoader";
import { useIntersectionObserver } from "@/hooks/useIntersectionObserver";

import { useMemoryInfiniteMock } from "@/hooks/useMemoryInfiniteMock";
import { YearSection } from "./YearSection";

export function TimelineInfinite() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useMemoryInfiniteMock();

  const years = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data],
  );

  const loaderRef = useRef<HTMLDivElement>(null);

  useIntersectionObserver({
    ref: loaderRef,

    enabled: !!hasNextPage,

    onIntersect() {
      fetchNextPage();
    },
  });

  return (
    <>
      <div className="space-y-14">
        {years.map((year) => (
          <YearSection key={year.year} year={year} />
        ))}
      </div>

      <div ref={loaderRef} />

      <InfiniteLoader loading={isFetchingNextPage} />
    </>
  );
}
