import { AgentStatus } from "./AgentStatus";

interface Props {
  completed: string[];

  pending: string[];
}

export function AgentProgress({
  completed,

  pending,
}: Props) {
  return (
    <div className="space-y-3">
      <h4 className="font-semibold">AI Planning Agents</h4>

      <div className="flex flex-wrap gap-2">
        {completed.map((agent) => (
          <AgentStatus key={agent} name={agent} completed />
        ))}

        {pending.map((agent) => (
          <AgentStatus key={agent} name={agent} completed={false} />
        ))}
      </div>
    </div>
  );
}
