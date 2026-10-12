import { Skeleton } from "@/components/core/Skeleton";

export function TripSkeleton() {
  return (
    <div aria-busy className="space-y-8">
      <span className="sr-only" role="status">
        Loading your trip
      </span>

      <Skeleton className="h-56 rounded-3xl" />

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          <div className="flex gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[4.5rem] w-[4.75rem] shrink-0" />
            ))}
          </div>
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>

        <div className="space-y-4">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
