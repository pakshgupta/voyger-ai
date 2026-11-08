"use client";

import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { formatMoney } from "@/features/trip/lib/itinerary";
import { useCurrencies } from "@/queries/currency";
import { currencyService } from "@/services/currency";

import { CURRENCIES, type PlannerFormValues } from "../schema";

/** Converted budgets are rounded to something a person would type. */
function roundAmount(n: number): number {
  if (n >= 10_000) return Math.round(n / 100) * 100;
  if (n >= 1_000) return Math.round(n / 10) * 10;
  return Math.round(n);
}

/**
 * Budget and currency. Every currency with a live rate is listed; switching
 * converts a budget already typed in at today's rate, so ₹30,000 becomes
 * about $340 rather than $30,000.
 */
export function BudgetFields({
  form,
}: {
  form: UseFormReturn<PlannerFormValues>;
}) {
  const {
    register,
    getValues,
    setValue,
    formState: { errors },
  } = form;
  const currencies = useCurrencies();
  const [note, setNote] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);

  const list =
    currencies.data?.length
      ? currencies.data
      : CURRENCIES.map((code) => ({ code, name: code, symbol: "" }));
  const current = getValues("currency");
  // A currency saved on the profile that the list no longer has stays usable.
  const options = list.some((c) => c.code === current)
    ? list
    : [{ code: current, name: current, symbol: "" }, ...list];

  const currencyField = register("currency");

  const onCurrencyChange = async (next: string) => {
    const previous = getValues("currency");
    const amount = Number(getValues("budget"));
    setNote(null);
    if (!amount || amount <= 0 || previous === next) return;

    setConverting(true);
    try {
      const { rate } = await currencyService.rate(previous, next);
      const converted = roundAmount(amount * rate);
      setValue("budget", String(converted), { shouldValidate: true });
      setNote(
        `Converted from ${formatMoney(amount, previous)} at today's rate.`,
      );
    } catch {
      setNote(
        `Couldn't convert from ${previous} right now; check the amount.`,
      );
    } finally {
      setConverting(false);
    }
  };

  return (
    <div className="space-y-1.5 sm:max-w-lg">
      <div className="grid gap-3 sm:grid-cols-[1fr_13rem]">
        <Field
          label="Budget (the most you'll spend)"
          error={errors.budget?.message}
          hint={
            note ??
            "For everyone, everything included. Voyager plans under it, never over."
          }
        >
          {(control) => (
            <Input
              {...control}
              {...register("budget", { onChange: () => setNote(null) })}
              inputMode="decimal"
              placeholder="e.g. 30000"
              disabled={converting}
            />
          )}
        </Field>

        <Field label="Currency">
          {(control) => (
            <NativeSelect
              {...control}
              {...currencyField}
              onChange={(event) => {
                void onCurrencyChange(event.target.value);
                void currencyField.onChange(event);
              }}
              disabled={converting}
            >
              {options.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                  {c.name !== c.code ? ` · ${c.name}` : ""}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>
    </div>
  );
}
