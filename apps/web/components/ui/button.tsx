import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

import { Spinner } from "./spinner";

/**
 * Variants
 *  default     Ocean. The one primary action on a screen.
 *  accent      The "Plan with Voyager" moments. Same trusted blue as the
 *              primary (a loud orange button read as gimmicky), slightly brighter.
 *  secondary   Sand. Supporting actions next to a primary.
 *  outline     Bordered. Low-emphasis actions on cards.
 *  ghost       No chrome. Toolbars, icon buttons, tertiary actions.
 *  destructive Brick. Deleting or ending something.
 *  link        Inline text action.
 *
 * Default is 40px (44px on touch screens via the lg size where it matters).
 */
const buttonVariants = cva(
  [
    "group/button inline-flex shrink-0 items-center justify-center gap-2",
    "rounded-lg border border-transparent text-sm font-semibold whitespace-nowrap select-none",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out-soft",
    "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    "active:translate-y-px motion-reduce:active:translate-y-0",
    "disabled:pointer-events-none disabled:opacity-50",
    "aria-busy:pointer-events-none",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-soft hover:bg-ocean-800",
        accent: "bg-ocean-600 text-white shadow-soft hover:bg-ocean-700",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-paper-deeper",
        outline:
          "border-line-strong bg-card text-foreground shadow-soft hover:bg-paper",
        ghost: "text-foreground hover:bg-paper-deep",
        destructive: "bg-brick-600 text-white shadow-soft hover:bg-brick-700",
        link: "h-auto rounded-sm px-0 text-ocean-700 underline-offset-4 hover:underline",
      },
      size: {
        xs: "h-7 gap-1.5 rounded-md px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-8 rounded-md px-3 text-[0.8125rem] [&_svg:not([class*='size-'])]:size-3.5",
        default: "h-10 px-4",
        lg: "h-11 px-5 text-[0.9375rem]",
        icon: "size-10",
        "icon-xs": "size-8 rounded-md [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8 rounded-md [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Shows a spinner, disables the button and announces it as busy. */
    loading?: boolean;
  };

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, className }));

  if (asChild) {
    return (
      <Slot.Root
        data-slot="button"
        data-variant={variant}
        data-size={size}
        className={classes}
        {...props}
      >
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export { Button, buttonVariants };
