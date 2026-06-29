import { Loader2 } from "lucide-react";

interface Props {
  message: string;
}

export function ThinkingIndicator({ message }: Props) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-[#F8F5EF] p-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>

      <div>
        <div className="font-semibold">Voyager is thinking...</div>

        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
