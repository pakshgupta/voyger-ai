"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Bike,
  BedDouble,
  Bus,
  HelpCircle,
  Home,
  Minus,
  Plane,
  Plus,
  Sparkles,
  TentTree,
  TrainFront,
  type LucideIcon,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

import { tripLength } from "../lib/plan";
import { PlaceInput } from "./PlaceInput";
import {
  CURRENCIES,
  INTERESTS,
  MAX_TRAVELERS,
  STAY_TYPES,
  TRAVEL_MODES,
  defaultFormValues,
  plannerSchema,
  todayISO,
  type PlannerFormValues,
} from "../schema";

const MODE_ICON: Record<(typeof TRAVEL_MODES)[number]["id"], LucideIcon> = {
  own_vehicle: Bike,
  bus: Bus,
  train: TrainFront,
  flight: Plane,
  unsure: HelpCircle,
};

const STAY_ICON: Record<(typeof STAY_TYPES)[number]["id"], LucideIcon> = {
  hotel: BedDouble,
  budget: TentTree,
  none: Home,
};

/** One choice from a few, as a row of pills (a radio group underneath). */
function Choices<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  icons,
}: {
  legend: string;
  name: string;
  options: readonly { id: T; label: string; hint?: string }[];
  value: T;
  onChange: (value: T) => void;
  icons: Record<T, LucideIcon>;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const Icon: LucideIcon = icons[option.id];
          const on = option.id === value;

          return (
            <label
              key={option.id}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-2xl border px-3.5 py-2 text-sm transition-colors",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                on
                  ? "border-ocean-700 bg-ocean-700 text-white"
                  : "border-line-strong bg-card text-foreground hover:bg-paper-deep",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.id}
                checked={on}
                onChange={() => onChange(option.id)}
                className="sr-only"
              />
              <Icon className="size-4 shrink-0" aria-hidden />
              <span>
                <span className="font-semibold">{option.label}</span>
                {option.hint && (
                  <span className={cn("block text-xs", on ? "text-white/80" : "text-ink-soft")}>
                    {option.hint}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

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
    // Values from an earlier visit may predate newer fields.
    defaultValues: { ...defaultFormValues, ...initial },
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
      <Controller
        control={control}
        name="destination"
        render={({ field }) => (
          <Field
            label="Where would you like to go?"
            error={errors.destination?.message}
          >
            {(props) => (
              <PlaceInput
                control={props}
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="Mussoorie, Lisbon, Kyoto…"
                autoFocus
              />
            )}
          </Field>
        )}
      />

      <Field
        label="Name your trip (optional)"
        error={errors.tripName?.message}
        hint="Leave blank and Voyager will name it for you."
      >
        {(control) => (
          <Input
            {...control}
            {...register("tripName")}
            maxLength={120}
            placeholder="Monsoon weekend with friends"
          />
        )}
      </Field>

      <Controller
        control={control}
        name="origin"
        render={({ field }) => (
          <Field
            label="Starting from"
            error={errors.origin?.message}
            hint="Your town or city. Getting there counts towards the budget."
          >
            {(props) => (
              <PlaceInput
                control={props}
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="Dehradun, Delhi…"
              />
            )}
          </Field>
        )}
      />

      <Controller
        control={control}
        name="travelMode"
        render={({ field }) => (
          <Choices
            legend="How are you getting there?"
            name={field.name}
            options={TRAVEL_MODES}
            value={field.value}
            onChange={field.onChange}
            icons={MODE_ICON}
          />
        )}
      />

      <Controller
        control={control}
        name="stayType"
        render={({ field }) => (
          <Choices
            legend="Where will you stay?"
            name={field.name}
            options={STAY_TYPES}
            value={field.value}
            onChange={field.onChange}
            icons={STAY_ICON}
          />
        )}
      />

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
            hint="Everything: getting there, the stay, food and activities. Leave blank if you're flexible."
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
