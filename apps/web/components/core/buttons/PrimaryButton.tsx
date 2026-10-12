import * as React from "react";

import { Button } from "@/components/ui/button";

type PrimaryButtonProps = React.ComponentProps<typeof Button>;

/** The screen's one main action (ocean). */
export function PrimaryButton(props: PrimaryButtonProps) {
  return <Button variant="default" {...props} />;
}
