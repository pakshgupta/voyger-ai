import * as React from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * A styled native <select>: best keyboard, screen-reader and mobile behaviour
 * for short lists like currencies.
 */
function NativeSelect({
  className,
  children,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        data-slot="select"
        className={cn(
          "h-10 w-full appearance-none rounded-lg border border-input bg-card pl-3 pr-9 text-base text-foreground shadow-soft sm:text-[0.9375rem]",
          "transition-[border-color,box-shadow] duration-150 ease-out-soft hover:border-ink-mute",
          "outline-none focus-visible:border-ocean-600 focus-visible:ring-4 focus-visible:ring-ocean-500/20",
          "disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft"
      />
    </div>
  );
}

export { NativeSelect };
