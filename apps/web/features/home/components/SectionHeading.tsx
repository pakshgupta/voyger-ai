import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeadingProps {
  /** Small uppercase label above the title. */
  badge?: string;
  title: string;
  description?: string;
  /** Optional "see all" style link on the right. */
  action?: { label: string; href: string };
}

export function SectionHeading({
  badge,
  title,
  description,
  action,
}: SectionHeadingProps) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="space-y-2">
        {badge && <p className="eyebrow text-sunset-700">{badge}</p>}

        <h2 className="heading-2 text-foreground">{title}</h2>

        {description && (
          <p className="max-w-2xl text-ink-soft">{description}</p>
        )}
      </div>

      {action && (
        <Link
          href={action.href}
          className="group hidden shrink-0 items-center gap-1.5 rounded-sm text-sm font-semibold text-ocean-700 underline-offset-4 hover:underline sm:inline-flex"
        >
          {action.label}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </Link>
      )}
    </div>
  );
}
