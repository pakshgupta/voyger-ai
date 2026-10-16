import { BaseCard } from "./BaseCard";

interface MetricCardProps {
  icon: React.ReactNode;

  value: string;

  label: string;

  helper?: string;
}

export function MetricCard({ icon, value, label, helper }: MetricCardProps) {
  return (
    <BaseCard hover>
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        {icon}
      </div>

      <h3 className="mt-6 text-2xl font-bold">{value}</h3>

      <p className="mt-2 font-semibold">{label}</p>

      {helper && <p className="mt-2 text-sm text-muted-foreground">{helper}</p>}
    </BaseCard>
  );
}
