import { Skeleton } from "@/components/core/Skeleton";

export function MemorySkeleton() {
  return (
    <div className="space-y-14">
      {Array.from({ length: 2 }).map((_, yearIndex) => (
        <section key={yearIndex} className="space-y-8">
          <div className="flex items-center gap-5">
            <Skeleton className="h-10 w-28 rounded-xl" />

            <Skeleton className="h-px flex-1" />

            <Skeleton className="h-5 w-16 rounded-full" />
          </div>

          <div className="grid gap-8 xl:grid-cols-2">
            {Array.from({ length: 2 }).map((_, cardIndex) => (
              <article
                key={cardIndex}
                className="overflow-hidden rounded-[32px] border"
              >
                <Skeleton className="h-64 w-full" />

                <div className="space-y-5 p-6">
                  <Skeleton className="h-5 w-40" />

                  <Skeleton className="h-5 w-60" />

                  <Skeleton className="h-20 w-full rounded-2xl" />

                  <div className="flex gap-2">
                    <Skeleton className="h-8 w-20 rounded-full" />
                    <Skeleton className="h-8 w-20 rounded-full" />
                    <Skeleton className="h-8 w-20 rounded-full" />
                  </div>

                  <Skeleton className="h-11 w-full rounded-full" />
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
