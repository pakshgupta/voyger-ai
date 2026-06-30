import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

interface GalleryControlsProps {
  onPrevious: () => void;

  onNext: () => void;
}

export function GalleryControls({ onPrevious, onNext }: GalleryControlsProps) {
  return (
    <>
      <Button
        size="icon"
        variant="secondary"
        className="absolute left-6 top-1/2 z-40 h-14 w-14 -translate-y-1/2 rounded-full"
        onClick={onPrevious}
      >
        <ChevronLeft className="h-6 w-6" />
      </Button>

      <Button
        size="icon"
        variant="secondary"
        className="absolute right-6 top-1/2 z-40 h-14 w-14 -translate-y-1/2 rounded-full"
        onClick={onNext}
      >
        <ChevronRight className="h-6 w-6" />
      </Button>
    </>
  );
}
