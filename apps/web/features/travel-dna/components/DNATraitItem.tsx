interface Props {
  title: string;

  percentage: number;

  description: string;

  color: string;
}

export function DNATraitItem({ title, percentage, description, color }: Props) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[180px_1fr]">
      <div className="text-7xl font-black" style={{ color }}>
        {percentage}%
      </div>

      <div>
        <h3 className="text-3xl font-bold">{title}</h3>

        <p className="mt-5 text-lg leading-9 text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}
