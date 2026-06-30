import type { UserPreference } from "../types";

interface Props {
  preferences: UserPreference[];
}

export function Preferences({ preferences }: Props) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <h2 className="mb-16 text-5xl font-bold">Preferences</h2>

      <div className="grid gap-6 md:grid-cols-2">
        {preferences.map((item) => (
          <div
            key={item.title}
            className="rounded-[28px] bg-white p-8 shadow-sm"
          >
            <div className="text-sm uppercase tracking-wider text-muted-foreground">
              {item.title}
            </div>

            <div className="mt-3 text-2xl font-bold">{item.value}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
