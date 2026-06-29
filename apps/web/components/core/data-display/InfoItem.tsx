import * as React from "react";

import { BaseCard } from "../cards/BaseCard";

interface InfoItemProps {
  icon: React.ReactNode;

  label: string;

  value: React.ReactNode;
}

export function InfoItem({ icon, label, value }: InfoItemProps) {
  return (
    <BaseCard padding="sm" className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="text-primary">{icon}</div>

        <span className="text-sm text-muted-foreground">{label}</span>
      </div>

      <span className="font-semibold">{value}</span>
    </BaseCard>
  );
}
