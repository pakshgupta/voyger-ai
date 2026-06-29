import { CheckCircle2, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";

interface Props {
  name: string;

  completed: boolean;
}

export function AgentStatus({
  name,

  completed,
}: Props) {
  return (
    <Badge
      variant={completed ? "secondary" : "outline"}
      className="rounded-full"
    >
      {completed ? (
        <CheckCircle2 className="mr-1 h-3 w-3" />
      ) : (
        <Loader2 className="mr-1 h-3 w-3 animate-spin" />
      )}

      {name}
    </Badge>
  );
}
