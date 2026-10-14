interface Props {
  current: number;

  total: number;
}

export function ProgressBar({ current, total }: Props) {
  const width = (current / total) * 100;

  return (
    <div className="mx-auto mb-14 max-w-xl">
      <p className="mb-4 text-sm text-muted-foreground">
        Step {current} of {total}
      </p>

      <div
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-label="Setup progress"
        className="h-2 rounded-full bg-muted"
      >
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
