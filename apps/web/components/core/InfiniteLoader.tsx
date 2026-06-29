"use client";

import { Loader2 } from "lucide-react";

interface InfiniteLoaderProps {
  loading: boolean;
}

export function InfiniteLoader({ loading }: InfiniteLoaderProps) {
  return (
    <div className="flex justify-center py-10">
      {loading && <Loader2 className="h-8 w-8 animate-spin text-primary" />}
    </div>
  );
}
