import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { ExportOption } from "../types";

interface Props {
  exports: ExportOption[];
}

export function ExportMemories({ exports }: Props) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <h2 className="mb-16 text-5xl font-bold">Export</h2>

      <div className="space-y-6">
        {exports.map((item) => (
          <div
            key={item.title}
            className="flex items-center justify-between rounded-[28px] bg-white p-8 shadow-sm"
          >
            <div>
              <h3 className="text-2xl font-bold">{item.title}</h3>

              <p className="mt-3 text-muted-foreground">{item.description}</p>
            </div>

            <Button className="rounded-full">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}
