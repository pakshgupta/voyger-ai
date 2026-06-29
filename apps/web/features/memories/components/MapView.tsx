import { MapPinned } from "lucide-react";

import { Card } from "@/components/ui/card";

export function MapView() {
  return (
    <Card className="flex h-[650px] flex-col items-center justify-center rounded-[32px] border-dashed">
      <MapPinned className="h-20 w-20 text-primary" />

      <h2 className="mt-8 text-3xl font-bold">Interactive Travel Map</h2>

      <p className="mt-3 max-w-xl text-center text-muted-foreground">
        Every trip you've taken will appear on an interactive world map. Click
        any destination to instantly open its Memory Book.
      </p>
    </Card>
  );
}
