"use client";

import { MemorySearch } from "./MemorySearch";
import { MemoryViewSwitcher } from "./MemoryViewSwitcher";

export function MemoryToolbar() {
  return (
    <section className="flex flex-col gap-6 rounded-[32px] border bg-card p-6 shadow-sm lg:flex-row lg:items-center lg:justify-between">
      <div className="w-full lg:max-w-xl">
        <MemorySearch />
      </div>

      <MemoryViewSwitcher />
    </section>
  );
}
