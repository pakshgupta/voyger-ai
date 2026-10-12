import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

const alertVariants = cva(
  "flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed",
  {
    variants: {
      variant: {
        danger: "border-brick-600/25 bg-brick-50 text-brick-700",
        warning: "border-gold-700/25 bg-gold-100 text-gold-foreground",
        success: "border-moss-600/25 bg-moss-50 text-moss-700",
        info: "border-ocean-300/60 bg-ocean-50 text-ocean-800",
      },
    },
    defaultVariants: { variant: "info" },
  },
);

const icons = {
  danger: AlertCircle,
  warning: TriangleAlert,
  success: CheckCircle2,
  info: Info,
} as const;

interface AlertProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof alertVariants> {
  title?: string;
}

/** Danger and warning interrupt screen readers; success and info are polite. */
function Alert({
  className,
  variant = "info",
  title,
  children,
  ...props
}: AlertProps) {
  const Icon = icons[variant ?? "info"];
  const urgent = variant === "danger" || variant === "warning";

  return (
    <div
      role={urgent ? "alert" : "status"}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      <Icon className="mt-0.5 size-[1.125rem] shrink-0" aria-hidden />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export { Alert, alertVariants };
