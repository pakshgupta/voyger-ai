import { Skeleton } from "@/components/core/Skeleton";

export function DashboardSkeleton() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-8 lg:px-10">
      {/* Hero */}
      <div className="grid gap-8 lg:grid-cols-[1.35fr_420px]">
        <Skeleton className="h-[520px] rounded-[32px]" />

        <Skeleton className="h-[520px] rounded-[32px]" />
      </div>

      {/* AI Insight */}
      <Skeleton className="h-44 rounded-[32px]" />

      {/* Stats */}
      <div className="grid gap-5 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 rounded-3xl" />
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid gap-6 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-44 rounded-3xl" />
        ))}
      </div>

      {/* Recommendations */}
      <div className="grid gap-6 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-[420px] rounded-[32px]" />
        ))}
      </div>

      {/* Memories */}
      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <Skeleton key={index} className="h-[380px] rounded-[32px]" />
        ))}
      </div>
    </main>
  );
}
