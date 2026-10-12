import { cn } from "@/lib/utils";

interface Props {
  children: React.ReactNode;

  className?: string;
}

/** The single h1 of a page. */
export function PageHeading({ children, className }: Props) {
  return (
    <h1 className={cn("heading-1 text-foreground", className)}>{children}</h1>
  );
}
