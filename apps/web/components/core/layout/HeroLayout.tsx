import { cn } from "@/lib/utils";
import * as React from "react";

interface HeroLayoutProps extends React.HTMLAttributes<HTMLElement> {
  left: React.ReactNode;
  right?: React.ReactNode;
}

export function HeroLayout({
  left,
  right,
  className,
  ...props
}: HeroLayoutProps) {
  return (
    <section
      className={cn(
        "grid gap-8",
        right && "lg:grid-cols-[1.45fr_420px]",
        className,
      )}
      {...props}
    >
      <div>{left}</div>

      {right && <aside>{right}</aside>}
    </section>
  );
}
