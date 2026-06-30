import { Progress } from "@/components/ui/progress";

interface TripProgressProps {
  currentDay: number;
  totalDays: number;
}

export function TripProgress({ currentDay, totalDays }: TripProgressProps) {
  const progress = (currentDay / totalDays) * 100;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Journey Progress</h2>

        <span className="text-sm text-muted-foreground">
          Day {currentDay} of {totalDays}
        </span>
      </div>

      <Progress value={progress} />
    </section>
  );
}
