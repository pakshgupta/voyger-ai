import { cn } from "@/lib/utils";

interface Props {
  children: React.ReactNode;

  /** Small uppercase label above the heading. */
  eyebrow?: string;

  className?: string;
}

export function SectionHeading({ children, eyebrow, className }: Props) {
  return (
    <div className={cn("space-y-2", className)}>
      {eyebrow && <p className="eyebrow text-sunset-700">{eyebrow}</p>}
      <h2 className="heading-2 text-foreground">{children}</h2>
    </div>
  );
}
