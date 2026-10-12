import * as React from "react";

import { Button } from "@/components/ui/button";

type SecondaryButtonProps = React.ComponentProps<typeof Button>;

/** A supporting action next to a primary one. */
export function SecondaryButton(props: SecondaryButtonProps) {
  return <Button variant="outline" {...props} />;
}
