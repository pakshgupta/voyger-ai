"use client";

import { Download, Heart, Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export function FloatingActionBar() {
  return (
    <div className="fixed bottom-8 left-1/2 z-50 -translate-x-1/2">
      <div className="flex items-center gap-3 rounded-full border bg-background/90 p-3 shadow-2xl backdrop-blur-xl">
        <Button size="icon" variant="ghost" className="rounded-full">
          <Heart className="h-5 w-5" />
        </Button>

        <Button size="icon" variant="ghost" className="rounded-full">
          <Share2 className="h-5 w-5" />
        </Button>

        <Button className="rounded-full">
          <Download className="mr-2 h-4 w-4" />
          Export
        </Button>
      </div>
    </div>
  );
}
