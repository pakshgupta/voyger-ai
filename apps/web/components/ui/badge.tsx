import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

/**
 * Small status / label chips. Always pair color with text (and ideally an
 * icon) so meaning never depends on color alone.
 */
const badgeVariants = cva(
  [
    "inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full",
    "border border-transparent px-2.5 text-xs font-semibold whitespace-nowrap",
    "transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    "[&>svg]:pointer-events-none [&>svg]:size-3",
  ],
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        secondary: "bg-paper-deep text-ink-soft",
        info: "bg-ocean-50 text-ocean-800",
        accent: "bg-sunset-50 text-sunset-700",
        fresh: "bg-lagoon-50 text-lagoon-800",
        gold: "bg-gold-100 text-gold-foreground",
        success: "bg-moss-50 text-moss-700",
        destructive: "bg-brick-50 text-brick-700",
        outline: "border-line-strong text-foreground",
        ghost: "text-ink-soft hover:bg-paper-deep",
        link: "text-ocean-700 underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
