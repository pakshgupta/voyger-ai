"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Bike,
  BedDouble,
  Bus,
  Check,
  ChevronDown,
  HelpCircle,
  Home,
  Minus,
  Plane,
  Plus,
  ShieldCheck,
  Sparkles,
  TentTree,
  TrainFront,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";

import { AiUsageNote } from "@/components/ai-usage-note";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { tripLength } from "../lib/plan";
import { BudgetFields } from "./BudgetFields";
import { PlaceInput } from "./PlaceInput";
import {
  INTERESTS,
  MAX_TRAVELERS,
  MAX_TRIP_DAYS,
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

/** One choice from a few: a row of pills, or cards when each has a hint. */
function Choices<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  icons,
  cards = false,
}: {
  legend: string;
  name: string;
  options: readonly { id: T; label: string; hint?: string }[];
  value: T;
  onChange: (value: T) => void;
  icons: Record<T, LucideIcon>;
  cards?: boolean;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className={cn(cards ? "grid gap-2 sm:grid-cols-3" : "flex flex-wrap gap-2")}>
        {options.map((option) => {
          const Icon: LucideIcon = icons[option.id];
          const on = option.id === value;

          return (
            <label
              key={option.id}
              className={cn(
                "flex cursor-pointer gap-2.5 border bg-card text-sm transition-colors",
                cards
                  ? "items-start rounded-xl px-3.5 py-3"
                  : "h-9 items-center rounded-lg px-3",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                on
                  ? "border-ocean-600 bg-ocean-50 text-ocean-900 ring-1 ring-ocean-600"
                  : "border-line-strong text-foreground hover:border-ink-mute",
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
              <Icon
                className={cn(
                  "size-4 shrink-0",
                  cards && "mt-0.5",
                  on ? "text-ocean-700" : "text-ink-mute",
                )}
                aria-hidden
              />
              <span>
                <span className="font-semibold">{option.label}</span>
                {option.hint && (
                  <span className="mt-0.5 block text-xs text-ink-mute">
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

/** A titled group of fields; the title sits on the left from tablet width up. */
function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-line px-5 py-6 first:border-t-0 sm:px-8 md:grid-cols-[12rem_minmax(0,1fr)]">
      <div>
        <h2 className="heading-3">{title}</h2>
        <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-mute">
          {description}
        </p>
      </div>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  );
}

interface PlannerFormProps {
  /** Pre-filled when coming back from a plan or an error. */
  initial?: PlannerFormValues | null;
  onSubmit: (values: PlannerFormValues) => void;
}

export function PlannerForm({ initial, onSubmit }: PlannerFormProps) {
  const form = useForm<PlannerFormValues>({
    resolver: zodResolver(plannerSchema),
    mode: "onTouched",
    // Values from an earlier visit may predate newer fields.
    defaultValues: { ...defaultFormValues, ...initial },
  });
  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = form;

  const [startDate, endDate] = watch(["startDate", "endDate"]);
  const days =
    startDate && endDate && endDate >= startDate
      ? tripLength({ startDate, endDate })
      : null;

  const [travelMode, stayType, interests] = watch([
    "travelMode",
    "stayType",
    "interests",
  ]);
  const [moreOpen, setMoreOpen] = useState(false);
  // A problem in a folded-away field must never be hidden.
  const showMore = moreOpen || !!errors.tripName;
  const summary = [
    TRAVEL_MODES.find((m) => m.id === travelMode)?.label,
    STAY_TYPES.find((s) => s.id === stayType)?.label,
    interests.length
      ? `${interests.length} ${interests.length === 1 ? "interest" : "interests"}`
      : "No interests picked",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="overflow-hidden rounded-2xl border border-line bg-card shadow-card"
    >
      <FormSection
        title="The trip"
        description="Where, from where, when, and the most you'll spend. That's all Voyager needs."
      >
        <div className="grid gap-4 sm:grid-cols-2">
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
                    placeholder="Mussoorie, Goa, Udaipur…"
                    autoFocus={!field.value}
                  />
                )}
              </Field>
            )}
          />

          <Controller
            control={control}
            name="origin"
            render={({ field }) => (
              <Field label="Starting from" error={errors.origin?.message}>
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
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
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
            hint={
              days
                ? `${days} ${days === 1 ? "day" : "days"} · up to ${MAX_TRIP_DAYS}`
                : `Up to ${MAX_TRIP_DAYS} days`
            }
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
                  className="flex h-10 items-center gap-1 rounded-lg border border-input bg-card px-1 shadow-soft"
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
                    className="w-8 text-center text-sm font-semibold tabular-nums"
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
        </div>

        <BudgetFields form={form} />
      </FormSection>

      <section className="border-t border-line">
        <button
          type="button"
          aria-expanded={showMore}
          aria-controls="planner-more"
          onClick={() => setMoreOpen(!showMore)}
          className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-8"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">
              Fine-tune{" "}
              <span className="font-normal text-ink-mute">(optional)</span>
            </span>
            <span className="block truncate text-[0.8125rem] text-ink-mute">
              {summary}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-ink-mute transition-transform",
              showMore && "rotate-180",
            )}
            aria-hidden
          />
        </button>

        {showMore && (
          <div id="planner-more" className="border-t border-line">
            <FormSection
              title="Getting there"
              description="Not sure? Voyager compares options from the nearest stations and airports."
            >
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
            </FormSection>

            <FormSection
              title="Stay"
              description="The stay counts towards the budget."
            >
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
                    cards
                  />
                )}
              />
            </FormSection>

            <FormSection
              title="Interests"
              description="Pick any. Voyager balances the days around them."
            >
              <Controller
                control={control}
                name="interests"
                render={({ field }) => (
                  <fieldset>
                    <legend className="sr-only">What do you enjoy?</legend>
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
                              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-semibold outline-none transition-colors",
                              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                              on
                                ? "border-ocean-600 bg-ocean-50 text-ocean-900"
                                : "border-line-strong bg-card text-ink-soft hover:border-ink-mute hover:text-foreground",
                            )}
                          >
                            {on && <Check className="size-3.5" aria-hidden />}
                            {interest}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                )}
              />
            </FormSection>

            <FormSection
              title="Name"
              description="Leave blank and Voyager will name it."
            >
              <Field label="Trip name" error={errors.tripName?.message}>
                {(control) => (
                  <Input
                    {...control}
                    {...register("tripName")}
                    maxLength={120}
                    placeholder="Monsoon weekend with friends"
                  />
                )}
              </Field>
            </FormSection>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-t border-line bg-paper px-5 py-4 sm:px-8">
        <p className="flex items-center gap-2 text-[0.8125rem] text-ink-soft">
          <ShieldCheck className="size-4 shrink-0 text-moss-600" aria-hidden />
          You&rsquo;ll review the plan first. Nothing is saved until you say so.
        </p>
        <div className="flex flex-col items-end gap-1.5">
          <Button type="submit">
            <Sparkles /> Plan my trip
          </Button>
          <AiUsageNote />
        </div>
      </div>
    </form>
  );
}
