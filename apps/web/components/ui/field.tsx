"use client";

import * as React from "react";
import { AlertCircle } from "lucide-react";

import { cn } from "@/lib/utils";

/** Props to spread onto the control so it is labelled and described. */
export interface FieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

interface FieldProps {
  label: string;
  /** Helper text shown under the control until there is an error. */
  hint?: string;
  error?: string;
  /** Right-aligned content on the label row, e.g. "Forgot password?". */
  action?: React.ReactNode;
  className?: string;
  children: (control: FieldControlProps) => React.ReactNode;
}

/**
 * Label + control + hint/error, wired together for assistive tech.
 *
 *   <Field label="Email" error={errors.email?.message}>
 *     {(control) => <Input type="email" {...control} {...register("email")} />}
 *   </Field>
 *
 * Errors are announced (role="alert") and always include an icon and text, so
 * state is never conveyed by color alone.
 */
export function Field({
  label,
  hint,
  error,
  action,
  className,
  children,
}: FieldProps) {
  const id = React.useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-foreground">
          {label}
        </label>
        {action}
      </div>

      {children({
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
      })}

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-1.5 text-sm text-brick-700"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="caption">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
