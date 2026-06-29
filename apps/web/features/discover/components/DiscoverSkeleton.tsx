import { Skeleton } from "@/components/core/Skeleton";

export function DiscoverSkeleton() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-14 px-6 py-10 lg:px-10">
      <Skeleton className="h-[580px] rounded-[32px]" />

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-[420px] rounded-[32px]" />
        ))}
      </div>
    </main>
  );
}
