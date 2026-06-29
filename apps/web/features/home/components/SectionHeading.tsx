interface SectionHeadingProps {
  badge?: string;
  title: string;
  description?: string;
}

export function SectionHeading({
  badge,
  title,
  description,
}: SectionHeadingProps) {
  return (
    <div className="space-y-4">
      {badge && (
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#2563EB]">
          {badge}
        </p>
      )}

      <h2 className="text-4xl font-bold tracking-tight">{title}</h2>

      {description && (
        <p className="max-w-2xl leading-7 text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}
