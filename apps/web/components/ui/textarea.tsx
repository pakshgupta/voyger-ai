import * as React from "react";

import { cn } from "@/lib/utils";

/** Same field language as <Input>: card fill, 3:1 border, 16px text. */
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "min-h-24 w-full rounded-lg border border-input bg-card px-3 py-2.5 text-base text-foreground shadow-soft sm:text-[0.9375rem]",
        "transition-[border-color,box-shadow] duration-150 ease-out-soft",
        "placeholder:text-ink-mute hover:border-ink-mute",
        "outline-none focus-visible:border-ocean-600 focus-visible:ring-4 focus-visible:ring-ocean-500/20",
        "disabled:cursor-not-allowed disabled:bg-paper-deep disabled:opacity-60",
        "aria-invalid:border-brick-600 aria-invalid:ring-4 aria-invalid:ring-brick-600/15",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
