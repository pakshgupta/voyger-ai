"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Minus, Plus, Sparkles } from "lucide-react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

import { tripLength } from "../lib/plan";
import {
  CURRENCIES,
  INTERESTS,
  MAX_TRAVELERS,
  defaultFormValues,
  plannerSchema,
  todayISO,
  type PlannerFormValues,
} from "../schema";

interface PlannerFormProps {
  /** Pre-filled when coming back from a plan or an error. */
  initial?: PlannerFormValues | null;
  onSubmit: (values: PlannerFormValues) => void;
}

export function PlannerForm({ initial, onSubmit }: PlannerFormProps) {
  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<PlannerFormValues>({
    resolver: zodResolver(plannerSchema),
    mode: "onTouched",
    defaultValues: initial ?? defaultFormValues,
  });

  const [startDate, endDate] = watch(["startDate", "endDate"]);
  const days =
    startDate && endDate && endDate >= startDate
      ? tripLength({ startDate, endDate })
      : null;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-6 rounded-3xl border border-line bg-card p-6 shadow-card sm:p-8"
    >
      <Field
        label="Where would you like to go?"
        error={errors.destination?.message}
      >
        {(control) => (
          <Input
            {...control}
            {...register("destination")}
            placeholder="Lisbon, Kyoto, the Amalfi Coast…"
            autoComplete="off"
            autoFocus
          />
        )}
      </Field>

      <Field
        label="Flying from (optional)"
        error={errors.origin?.message}
        hint="A city or airport, like Delhi or DEL. Adds flight options to your plan."
      >
        {(control) => (
          <Input
            {...control}
            {...register("origin")}
            placeholder="Delhi"
            autoComplete="off"
          />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="From" error={errors.startDate?.message}>
          {(control) => (
            <Input
              {...control}
              {...register("startDate")}
              type="date"
              min={todayISO()}
            />
          )}
        </Field>

        <Field
          label="To"
          error={errors.endDate?.message}
          hint={days ? `${days} ${days === 1 ? "day" : "days"}` : undefined}
        >
          {(control) => (
            <Input
              {...control}
              {...register("endDate")}
              type="date"
              min={startDate || todayISO()}
            />
          )}
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
        <Controller
          control={control}
          name="travelers"
          render={({ field }) => (
            <div className="space-y-1.5">
              <span
                id="travelers-label"
                className="block text-sm font-semibold"
              >
                Travelers
              </span>
              <div
                role="group"
                aria-labelledby="travelers-label"
                className="flex h-11 items-center gap-1 rounded-lg border border-input bg-card px-1"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Fewer travelers"
                  disabled={field.value <= 1}
                  onClick={() => field.onChange(field.value - 1)}
                >
                  <Minus />
                </Button>
                <output
                  aria-live="polite"
                  className="w-10 text-center text-base font-semibold tabular-nums"
                >
                  {field.value}
                </output>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="More travelers"
                  disabled={field.value >= MAX_TRAVELERS}
                  onClick={() => field.onChange(field.value + 1)}
                >
                  <Plus />
                </Button>
              </div>
            </div>
          )}
        />

        <div className="grid grid-cols-[1fr_6.5rem] gap-3">
          <Field
            label="Budget (optional)"
            error={errors.budget?.message}
            hint="For the whole trip. Leave blank if you're flexible."
          >
            {(control) => (
              <Input
                {...control}
                {...register("budget")}
                inputMode="decimal"
                placeholder="e.g. 2500"
              />
            )}
          </Field>

          <Field label="Currency">
            {(control) => (
              <NativeSelect {...control} {...register("currency")}>
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </NativeSelect>
            )}
          </Field>
        </div>
      </div>

      <Controller
        control={control}
        name="interests"
        render={({ field }) => (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">
              What do you enjoy?{" "}
              <span className="font-normal text-ink-soft">Pick any</span>
            </legend>

            <div className="flex flex-wrap gap-2">
              {INTERESTS.map((interest) => {
                const on = field.value.includes(interest);

                return (
                  <button
                    key={interest}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      field.onChange(
                        on
                          ? field.value.filter((v) => v !== interest)
                          : [...field.value, interest],
                      )
                    }
                    className={cn(
                      "h-10 rounded-full border px-4 text-sm font-semibold outline-none transition-colors",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      on
                        ? "border-ocean-700 bg-ocean-700 text-white"
                        : "border-line-strong bg-card text-foreground hover:bg-paper-deep",
                    )}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
      />

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-6">
        <Button type="submit" size="lg" variant="accent">
          <Sparkles /> Plan my trip
        </Button>
        <p className="caption max-w-xs">
          You&rsquo;ll review the plan first. Nothing is saved until you say so.
        </p>
      </div>
    </form>
  );
}
