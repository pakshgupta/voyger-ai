import Link from "next/link";

import { ArrowRight, BookOpen, Compass, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { QuickAction } from "../types";

interface QuickActionCardProps {
  action: QuickAction;
}

const icons = {
  sparkles: Sparkles,
  compass: Compass,
  "book-open": BookOpen,
};

export function QuickActionCard({ action }: QuickActionCardProps) {
  const Icon = icons[action.icon as keyof typeof icons] ?? Sparkles;

  return (
    <div className="group rounded-[28px] border bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#2563EB] transition-transform duration-300 group-hover:scale-110">
        <Icon className="h-7 w-7" />
      </div>

      <h3 className="mt-8 text-2xl font-semibold">{action.title}</h3>

      <p className="mt-4 leading-7 text-muted-foreground">
        {action.description}
      </p>

      <Button
        asChild
        variant="ghost"
        className="mt-8 rounded-full px-0 text-[#2563EB]"
      >
        <Link href={action.href}>
          Continue
          <ArrowRight className="ml-2 h-4 w-4" />
        </Link>
      </Button>
    </div>
  );
}
