"use client";

import { RefObject, useEffect } from "react";

interface UseIntersectionObserverProps<T extends Element> {
  ref: RefObject<T | null>;

  enabled: boolean;

  onIntersect: () => void;

  threshold?: number;

  root?: Element | null;

  rootMargin?: string;
}

export function useIntersectionObserver<T extends Element>({
  ref,
  enabled,
  onIntersect,
  threshold = 0.2,
  root = null,
  rootMargin = "0px",
}: UseIntersectionObserverProps<T>) {
  useEffect(() => {
    if (!enabled) return;

    const element = ref.current;

    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          onIntersect();
        }
      },
      {
        root,
        rootMargin,
        threshold,
      },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [enabled, onIntersect, ref, threshold, root, rootMargin]);
}
