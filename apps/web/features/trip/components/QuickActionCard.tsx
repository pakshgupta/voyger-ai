import { Camera, Map, Sparkles, Wallet } from "lucide-react";

import { Card } from "@/components/ui/card";

import type { ActionButton } from "../types";

interface Props {
  action: ActionButton;
}

const icons = {
  map: Map,

  camera: Camera,

  sparkles: Sparkles,

  wallet: Wallet,
};

export function QuickActionCard({ action }: Props) {
  const Icon = icons[action.icon as keyof typeof icons];

  return (
    <Card className="cursor-pointer rounded-[28px] p-6 transition-all hover:-translate-y-1 hover:shadow-lg">
      <div
        className={`flex h-14 w-14 items-center justify-center rounded-2xl text-white ${action.color}`}
      >
        <Icon className="h-7 w-7" />
      </div>

      <div className="mt-5 text-lg font-semibold">{action.title}</div>
    </Card>
  );
}
