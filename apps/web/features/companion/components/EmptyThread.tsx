import { Sparkles } from "lucide-react";

const GENERAL = [
  "What should I pack for my next trip?",
  "Suggest a quiet café for a slow morning",
  "What's a good way to spend a rainy afternoon?",
  "How do I get around a new city without a car?",
];

const ABOUT_TRIP = [
  "What's planned for today?",
  "Where should we eat tonight?",
  "Is this plan too packed?",
  "What should I pack for this trip?",
];

export function EmptyThread({
  tripTitle,
  onPick,
  disabled,
}: {
  /** Set when the chat was opened from a trip. */
  tripTitle?: string;
  onPick: (prompt: string) => void;
  disabled: boolean;
}) {
  const prompts = tripTitle ? ABOUT_TRIP : GENERAL;

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center py-8 text-center">
      <span
        aria-hidden
        className="grid size-14 place-items-center rounded-2xl bg-sunset-50 text-sunset-700"
      >
        <Sparkles className="size-6" />
      </span>

      <h2 className="heading-2 mt-5">
        {tripTitle ? `Ask about ${tripTitle}` : "How can I help?"}
      </h2>

      <p className="mt-2 text-ink-soft">
        Voyager knows your trips and what you like. Ask about places, plans or
        practical questions. It checks real information when it needs to.
      </p>

      <ul className="mt-6 flex flex-wrap justify-center gap-2">
        {prompts.map((prompt) => (
          <li key={prompt}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(prompt)}
              className="rounded-full border border-line-strong bg-card px-4 py-2 text-sm font-semibold text-foreground outline-none transition-colors hover:bg-paper-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
            >
              {prompt}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
