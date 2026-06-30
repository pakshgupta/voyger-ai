"use client";

import { Camera, Map, MessageCircle, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

export function BottomActionBar() {
  return (
    <div className="fixed bottom-8 left-1/2 z-50 -translate-x-1/2">
      <div className="flex items-center gap-3 rounded-full border bg-background/90 p-3 shadow-2xl backdrop-blur-xl">
        <Button size="icon" variant="ghost" className="rounded-full">
          <Map className="h-5 w-5" />
        </Button>

        <Button size="icon" variant="ghost" className="rounded-full">
          <Camera className="h-5 w-5" />
        </Button>

        <Button size="icon" className="h-14 w-14 rounded-full">
          <Plus className="h-6 w-6" />
        </Button>

        <Button size="icon" variant="ghost" className="rounded-full">
          <MessageCircle className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
