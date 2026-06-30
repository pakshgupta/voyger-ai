import { Download, Heart, Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export function GalleryToolbar() {
  return (
    <div className="flex gap-2">
      <Button size="icon" variant="secondary">
        <Heart className="h-4 w-4" />
      </Button>

      <Button size="icon" variant="secondary">
        <Share2 className="h-4 w-4" />
      </Button>

      <Button size="icon" variant="secondary">
        <Download className="h-4 w-4" />
      </Button>
    </div>
  );
}
