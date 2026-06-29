import { cn } from "@/lib/utils";

interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
}

export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <main
      className={cn("mx-auto w-full max-w-7xl px-6 py-10 lg:px-10", className)}
    >
      {children}
    </main>
  );
}
