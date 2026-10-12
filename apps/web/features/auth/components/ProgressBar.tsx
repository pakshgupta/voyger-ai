interface Props {
  current: number;

  total: number;
}

export function ProgressBar({ current, total }: Props) {
  const width = (current / total) * 100;

  return (
    <div className="mx-auto mb-14 max-w-xl">
      <div className="mb-4 flex justify-between text-sm text-muted-foreground">
        <span>Step {current}</span>

        <span>{total}</span>
      </div>

      <div className="h-2 rounded-full bg-muted">
        <div
          style={{
            width: `${width}%`,
          }}
          className="h-full rounded-full bg-sunset-500 transition-all duration-500"
        />
      </div>
    </div>
  );
}
