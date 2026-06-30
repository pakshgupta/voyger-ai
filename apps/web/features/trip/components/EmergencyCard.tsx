import { Ambulance, Building2, ShieldAlert } from "lucide-react";

import { Card } from "@/components/ui/card";

import type { EmergencyInfo } from "../types";

interface EmergencyCardProps {
  emergency: EmergencyInfo;
}

export function EmergencyCard({ emergency }: EmergencyCardProps) {
  return (
    <Card className="rounded-[32px] p-8">
      <h2 className="text-2xl font-bold">Emergency</h2>

      <div className="mt-8 space-y-5">
        <EmergencyRow
          icon={<ShieldAlert className="h-5 w-5" />}
          label="Police"
          value={emergency.police}
        />

        <EmergencyRow
          icon={<Ambulance className="h-5 w-5" />}
          label="Ambulance"
          value={emergency.ambulance}
        />

        <EmergencyRow
          icon={<Building2 className="h-5 w-5" />}
          label="Embassy"
          value={emergency.embassy}
        />
      </div>
    </Card>
  );
}

interface EmergencyRowProps {
  icon: React.ReactNode;

  label: string;

  value: string;
}

function EmergencyRow({ icon, label, value }: EmergencyRowProps) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-muted p-4">
      <div className="flex items-center gap-3">
        {icon}

        {label}
      </div>

      <div className="font-semibold">{value}</div>
    </div>
  );
}
