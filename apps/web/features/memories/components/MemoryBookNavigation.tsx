"use client";

import { useScrollSpy } from "@/hooks/useScrollSpy";
import { MEMORY_SECTIONS } from "../constants";

export function MemoryBookNavigation() {
  const active = useScrollSpy(MEMORY_SECTIONS.map((section) => section.id));

  function scroll(id: string) {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  return (
    <nav className="sticky top-20 z-40 rounded-[28px] border bg-background/80 p-4 backdrop-blur-xl">
      <div className="flex gap-3 overflow-x-auto">
        {MEMORY_SECTIONS.map((section) => (
          <button
            key={section.id}
            onClick={() => scroll(section.id)}
            className={`rounded-full px-5 py-2 text-sm font-medium transition

${
  active === section.id
    ? "bg-primary text-primary-foreground"
    : "hover:bg-muted"
}`}
          >
            {section.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
