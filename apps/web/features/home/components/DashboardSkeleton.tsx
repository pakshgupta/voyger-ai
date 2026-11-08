import { Skeleton } from "@/components/core/Skeleton";

/** Mirrors the loaded layout so nothing jumps when data arrives. */
export function DashboardSkeleton() {
  return (
    <div aria-busy className="space-y-12">
      <span className="sr-only" role="status">
        Loading your dashboard
      </span>

      <div className="space-y-3">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-12 w-72 max-w-full" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>

      <Skeleton className="h-80 rounded-2xl lg:h-72" />

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>

      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
