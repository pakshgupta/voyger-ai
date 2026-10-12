"use client";

import { SendHorizontal } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { MAX_MESSAGE_LENGTH } from "../types";

interface ComposerProps {
  onSend: (message: string) => void;
  /** A reply is on its way: typing stays possible, sending waits. */
  busy: boolean;
}

const MAX_HEIGHT = 168;

export function Composer({ onSend, busy }: ComposerProps) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  const trimmed = value.trim();
  const canSend = trimmed.length > 0 && !busy;
  const nearLimit = value.length > MAX_MESSAGE_LENGTH - 500;

  const resize = () => {
    const el = ref.current;
    if (!el) return;

    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
  };

  const send = () => {
    if (!canSend) return;

    onSend(trimmed);
    setValue("");
    requestAnimationFrame(resize);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      className="border-t border-line bg-card/80 p-3 sm:p-4"
    >
      <div className="flex items-end gap-2">
        <label htmlFor="companion-message" className="sr-only">
          Message Voyager
        </label>

        <textarea
          id="companion-message"
          ref={ref}
          rows={1}
          value={value}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Ask about your trip, a place, or what to do next…"
          onChange={(event) => {
            setValue(event.target.value);
            resize();
          }}
          onKeyDown={(event) => {
            // Enter sends; Shift+Enter makes a new line. Don't send while an
            // input method (e.g. for Japanese) is still composing text.
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              send();
            }
          }}
          className={cn(
            "max-h-[10.5rem] min-h-11 flex-1 resize-none rounded-xl border border-input bg-card px-3.5 py-2.5 text-base leading-snug text-foreground",
            "placeholder:text-ink-mute hover:border-ink-mute",
            "outline-none focus-visible:border-ocean-600 focus-visible:ring-4 focus-visible:ring-ocean-500/20",
          )}
        />

        <Button
          type="submit"
          size="icon"
          aria-label="Send message"
          disabled={!canSend}
        >
          <SendHorizontal />
        </Button>
      </div>

      <p className="caption mt-2 flex justify-between gap-3">
        <span>Enter to send · Shift+Enter for a new line</span>
        {nearLimit && (
          <span className="tabular-nums">
            {value.length}/{MAX_MESSAGE_LENGTH}
          </span>
        )}
      </p>
    </form>
  );
}
