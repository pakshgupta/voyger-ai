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
  default: "bg-white border border-black/5 shadow-sm",

  paper: "bg-paper border border-black/5 shadow-sm",

  glass: "bg-white/20 backdrop-blur-xl border border-white/20",

  outline: "border bg-transparent",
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
        "rounded-[28px]",
        "transition-all duration-300",

        padding[size],

        variants[variant],

        hover && "hover:-translate-y-1 hover:shadow-xl",

        interactive && "cursor-pointer active:scale-[0.98]",

        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
