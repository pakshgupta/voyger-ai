import { cn } from "@/lib/utils";
import * as React from "react";

interface StatGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  columns?: 2 | 3 | 4;
}

const columnClasses = {
  2: "grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-2 xl:grid-cols-4",
};

export function StatGroup({
  children,
  columns = 4,
  className,
  ...props
}: StatGroupProps) {
  return (
    <div
      className={cn("grid gap-6", columnClasses[columns], className)}
      {...props}
    >
      {children}
    </div>
  );
}
