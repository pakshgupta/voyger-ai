import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * 44px tall with 16px text (prevents iOS zoom-on-focus). The border meets the
 * 3:1 non-text contrast requirement; invalid state adds color AND relies on
 * the message from <Field>, never color alone.
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-lg border border-input bg-card px-3.5 text-base text-foreground",
        "shadow-[inset_0_1px_0_rgb(20_33_44/0.03)]",
        "transition-[border-color,box-shadow] duration-150 ease-out-soft",
        "placeholder:text-ink-mute hover:border-ink-mute",
        "outline-none focus-visible:border-ocean-600 focus-visible:ring-4 focus-visible:ring-ocean-500/20",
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
