import { cn } from "@/lib/utils";

const TINTS = [
  "bg-ocean-100 text-ocean-800",
  "bg-sunset-100 text-sunset-700",
  "bg-lagoon-100 text-lagoon-800",
  "bg-gold-100 text-gold-700",
];

/** The same person always gets the same colour. */
function tintOf(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TINTS[hash % TINTS.length]!;
}

export function Avatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");

  return (
    <span
      aria-hidden
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold",
        tintOf(name),
        className,
      )}
    >
      {initials || "?"}
    </span>
  );
}
