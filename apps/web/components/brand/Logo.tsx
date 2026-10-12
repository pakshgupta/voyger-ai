import Link from "next/link";

import { cn } from "@/lib/utils";

/** The Voyager mark: a route that bends once, ending at a sunset waypoint. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-9", className)}
      aria-hidden
      focusable="false"
    >
      <rect width="32" height="32" rx="9" className="fill-ocean-700" />
      <path
        d="M8 9.5 16 23.5 24 9.5"
        fill="none"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-paper"
      />
      <circle cx="24" cy="9.5" r="2.6" className="fill-sunset-500" />
    </svg>
  );
}

interface LogoProps {
  href?: string;
  className?: string;
  /** Light wordmark for use on dark (ocean) surfaces. */
  tone?: "default" | "inverse";
}

export function Logo({ href = "/", className, tone = "default" }: LogoProps) {
  return (
    <Link
      href={href}
      aria-label="Voyager home"
      className={cn(
        "inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
        className,
      )}
    >
      <LogoMark />
      <span
        className={cn(
          "font-display text-[1.375rem] font-semibold tracking-tight",
          tone === "inverse" ? "text-paper" : "text-ink",
        )}
      >
        Voyager
      </span>
    </Link>
  );
}
