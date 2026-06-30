import { ReactNode } from "react";

interface MemorySectionProps {
  id: string;

  children: ReactNode;
}

export function MemorySection({ id, children }: MemorySectionProps) {
  return (
    <section id={id} className="scroll-mt-32">
      {children}
    </section>
  );
}
