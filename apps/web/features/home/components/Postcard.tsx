import { cn } from "@/lib/utils";

import { postcardIndex } from "../lib/trips";

/**
 * Trips have no photo yet, so each gets a "postcard": a palette gradient
 * picked from its id, so it always looks the same. All end-stops keep white
 * text above 4.5:1.
 */
const GRADIENTS = [
  "from-ocean-900 to-ocean-700",
  "from-lagoon-800 to-lagoon-700",
  "from-ocean-800 to-lagoon-700",
  "from-ink to-ocean-800",
] as const;

export function postcardGradient(id: string) {
  return GRADIENTS[postcardIndex(id, GRADIENTS.length)];
}

/** Soft concentric "route" arcs that give the gradient some travel character. */
export function PostcardArcs({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 200"
      className={cn("pointer-events-none absolute text-white/15", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
    >
      <circle cx="160" cy="40" r="40" />
      <circle cx="160" cy="40" r="70" />
      <circle cx="160" cy="40" r="100" />
      <circle cx="160" cy="40" r="130" />
    </svg>
  );
}
