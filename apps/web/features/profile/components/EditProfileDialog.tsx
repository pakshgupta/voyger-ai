"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { CURRENCIES } from "@/features/planner/schema";
import { requestErrorMessage } from "@/lib/errors";
import { useCurrencies } from "@/queries/currency";
import { useUpdateProfile } from "@/queries/profile";

import type { Profile } from "../types";

/** Same rule as the API: handle@bank. */
const UPI_ID = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/;

export function EditProfileDialog({
  profile,
  open,
  onOpenChange,
}: {
  profile: Profile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const update = useUpdateProfile();
  const currencies: string[] =
    useCurrencies().data?.map((c) => c.code) ?? [...CURRENCIES];
  const [values, setValues] = useState({
    preferredName: profile.preferredName ?? "",
    homeCity: profile.homeCity ?? "",
    currency: profile.currency ?? "INR",
    bio: profile.bio ?? "",
    upiId: profile.upiId ?? "",
  });
  const upiInvalid =
    values.upiId.trim() !== "" && !UPI_ID.test(values.upiId.trim());

  const set =
    (key: keyof typeof values) => (e: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [key]: e.target.value }));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) update.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        title="Edit your profile"
        description="Voyager uses your home city and currency to pre-fill new plans."
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (upiInvalid) return;
            update.mutate(
              { ...values, upiId: values.upiId.trim() || null },
              { onSuccess: () => onOpenChange(false) },
            );
          }}
        >
          {update.isError && (
            <Alert variant="danger" title="We couldn't save that">
              {requestErrorMessage(update.error)}
            </Alert>
          )}

          <Field label="Your name" hint="What Voyager calls you.">
            {(control) => (
              <Input
                {...control}
                value={values.preferredName}
                onChange={set("preferredName")}
                maxLength={80}
                autoComplete="given-name"
              />
            )}
          </Field>

          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            <Field
              label="Home city"
              hint="Pre-fills “Flying from” when you plan."
            >
              {(control) => (
                <Input
                  {...control}
                  value={values.homeCity}
                  onChange={set("homeCity")}
                  maxLength={120}
                  placeholder="e.g. Delhi"
                />
              )}
            </Field>
            <Field label="Currency">
              {(control) => (
                <NativeSelect
                  {...control}
                  value={values.currency}
                  onChange={set("currency")}
                >
                  {(currencies.includes(values.currency)
                    ? currencies
                    : [values.currency, ...currencies]
                  ).map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          </div>

          <Field
            label="UPI ID (optional)"
            hint="Friends on a shared trip can pay you back in one tap."
            error={
              upiInvalid
                ? "That doesn't look like a UPI ID, e.g. name@okhdfcbank."
                : undefined
            }
          >
            {(control) => (
              <Input
                {...control}
                value={values.upiId}
                onChange={set("upiId")}
                maxLength={100}
                autoCapitalize="none"
                spellCheck={false}
                placeholder="e.g. asha@okicici"
              />
            )}
          </Field>

          <Field label="About you (optional)" hint="A line for your profile.">
            {(control) => (
              <Textarea
                {...control}
                value={values.bio}
                onChange={set("bio")}
                maxLength={300}
                rows={3}
              />
            )}
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={update.isPending}>
              Save
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
