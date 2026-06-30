import { X } from "lucide-react";

import { Button } from "@/components/ui/button";

interface GalleryHeaderProps {
  current: number;

  total: number;

  onClose: () => void;

  children?: React.ReactNode;
}

export function GalleryHeader({
  current,
  total,
  onClose,
  children,
}: GalleryHeaderProps) {
  return (
    <header className="absolute left-0 right-0 top-0 z-40 flex items-center justify-between px-8 py-6">
      <div className="rounded-full bg-black/40 px-4 py-2 text-sm font-semibold text-white backdrop-blur">
        {current + 1} / {total}
      </div>

      <div className="flex items-center gap-3">
        {children}

        <Button
          size="icon"
          variant="secondary"
          className="rounded-full"
          onClick={onClose}
        >
          <X className="h-5 w-5" />
        </Button>
      </div>
    </header>
  );
}
