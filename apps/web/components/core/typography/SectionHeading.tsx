import { cn } from "@/lib/utils";

interface Props {
  children: React.ReactNode;

  className?: string;
}

export function PageHeading({ children, className }: Props) {
  return (
    <h1
      className={cn(
        "font-display text-4xl font-extrabold tracking-tight sm:text-5xl",
        className,
      )}
    >
      {children}
    </h1>
  );
}
