"use client";

import { Loader2 } from "lucide-react";

export function DNALoaderStep() {
  return (
    <div className="py-40 text-center">
      <Loader2 className="mx-auto h-14 w-14 animate-spin text-sunset-700" />

      <h2 className="mt-10 text-5xl font-black">Creating your Travel DNA</h2>

      <p className="mt-8 text-xl text-muted-foreground">
        Learning your travel style...
        <br />
        Building your memory profile...
        <br />
        Personalizing Voyager...
      </p>
    </div>
  );
}
