"use client";

import { Heart } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export function FavoriteButton() {
  const [favorite, setFavorite] = useState(false);

  return (
    <Button
      size="icon"
      variant="secondary"
      onClick={() => setFavorite(!favorite)}
      className="rounded-full"
    >
      <Heart
        className={`h-5 w-5 transition ${
          favorite ? "fill-red-500 text-red-500" : ""
        }`}
      />
    </Button>
  );
}
