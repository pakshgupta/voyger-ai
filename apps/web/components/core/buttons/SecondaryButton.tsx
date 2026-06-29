import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SecondaryButtonProps = React.ComponentProps<typeof Button>;

export const SecondaryButton = React.forwardRef<
  HTMLButtonElement,
  SecondaryButtonProps
>(({ className, ...props }, ref) => {
  return (
    <Button
      ref={ref}
      variant="outline"
      className={cn("rounded-full", className)}
      {...props}
    />
  );
});

SecondaryButton.displayName = "SecondaryButton";
