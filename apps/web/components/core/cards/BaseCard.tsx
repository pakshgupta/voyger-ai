import { cn } from "@/lib/utils";

interface BaseCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;

  hover?: boolean;

  interactive?: boolean;

  padding?: "none" | "sm" | "md" | "lg";

  variant?: "default" | "glass" | "paper" | "outline";
}

const padding = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
};

const variants = {
  default: "bg-card border border-line shadow-card",

  paper: "bg-paper-deep/70 border border-line",

  glass: "bg-white/20 backdrop-blur-xl border border-white/30",

  outline: "border border-line-strong bg-transparent",
};

export function BaseCard({
  children,
  className,
  hover = false,
  interactive = false,
  padding: size = "md",
  variant = "default",
  ...props
}: BaseCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl",
        "transition-[transform,box-shadow] duration-300 ease-out-soft",

        padding[size],

        variants[variant],

        hover && "hover:-translate-y-0.5 hover:shadow-lift motion-reduce:hover:translate-y-0",

        interactive && "cursor-pointer active:scale-[0.98]",

        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
