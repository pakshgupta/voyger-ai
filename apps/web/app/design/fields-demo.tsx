"use client";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** Client component: <Field> takes a render function as its child. */
export function FieldsDemo() {
  return (
    <div className="space-y-4 rounded-2xl border border-line bg-card p-6 shadow-card">
      <Field label="Destination" hint="City, region or country.">
        {(c) => <Input {...c} placeholder="Lisbon, Portugal" />}
      </Field>
      <Field label="Email" error="That doesn't look like an email address.">
        {(c) => <Input {...c} defaultValue="paksh@" />}
      </Field>
    </div>
  );
}
