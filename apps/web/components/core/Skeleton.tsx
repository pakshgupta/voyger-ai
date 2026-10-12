import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

/**
 * Placeholder block while content loads. Decorative: put `aria-busy` on the
 * region and a visible or sr-only "Loading" label on the container instead.
 */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden
      className={cn("skeleton rounded-xl motion-reduce:animate-none", className)}
    />
  );
}
