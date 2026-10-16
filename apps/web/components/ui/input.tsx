import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * 40px tall; 16px text on phones (prevents iOS zoom-on-focus), 15px above. The border meets the
 * 3:1 non-text contrast requirement; invalid state adds color AND relies on
 * the message from <Field>, never color alone.
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-base text-foreground sm:text-[0.9375rem]",
        "shadow-soft",
        "transition-[border-color,box-shadow] duration-150 ease-out-soft",
        "placeholder:text-ink-mute hover:border-ink-mute",
        "outline-none focus-visible:border-ocean-600 focus-visible:ring-3 focus-visible:ring-ocean-500/15",
        "file:inline-flex file:h-8 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
        "disabled:cursor-not-allowed disabled:bg-paper-deep disabled:opacity-60",
        "aria-invalid:border-brick-600 aria-invalid:ring-4 aria-invalid:ring-brick-600/15",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
