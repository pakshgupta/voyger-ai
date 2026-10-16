"use client";

import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { Input } from "@/components/ui/input";
import type { FieldControlProps } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { placesService } from "@/services/places";

/**
 * A text field that suggests towns and cities as you type (a combobox). Any
 * text is still accepted: suggestions help, they don't restrict.
 */
export function PlaceInput({
  control,
  value,
  onChange,
  onBlur,
  name,
  placeholder,
  autoFocus,
}: {
  control: FieldControlProps;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  name: string;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);

  // Look up once typing pauses.
  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(value.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [value]);

  // Hold off until the debounced query catches up with the field, and skip a
  // value that was just picked from the list: it's already a full place.
  const settled = query === value.trim() && query !== picked;

  const suggestions = useQuery({
    queryKey: ["place-suggest", query.toLowerCase()],
    // The signal cancels a lookup that's still in flight when the query moves on.
    queryFn: ({ signal }) => placesService.suggest(query, signal),
    enabled: open && settled && query.length >= 2,
    staleTime: 60 * 60 * 1000,
    retry: false,
  });

  const items = (suggestions.data ?? []).filter(
    (s) => s.label.toLowerCase() !== value.trim().toLowerCase(),
  );
  const showList = open && items.length > 0;

  const choose = (label: string) => {
    onChange(label);
    setPicked(label.trim());
    setOpen(false);
    setActive(-1);
  };

  return (
    <div className="relative">
      <Input
        {...control}
        name={name}
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={
          showList && active >= 0 ? `${listId}-${active}` : undefined
        }
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          // Let a click on a suggestion land first.
          window.setTimeout(() => setOpen(false), 120);
          onBlur();
        }}
        onKeyDown={(e) => {
          if (!showList) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => (i + 1) % items.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
          } else if (e.key === "Enter" && active >= 0) {
            e.preventDefault();
            choose(items[active]!.label);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-72 overflow-y-auto rounded-2xl border border-line bg-popover p-1.5 shadow-lift"
        >
          {items.map((item, i) => (
            <li
              key={`${item.label}-${i}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // mousedown, so the input doesn't blur before the choice lands.
              onMouseDown={(e) => {
                e.preventDefault();
                choose(item.label);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm",
                i === active ? "bg-paper-deep" : "",
              )}
            >
              <MapPin className="size-4 shrink-0 text-ocean-600" aria-hidden />
              <span>
                <span className="font-semibold">{item.name}</span>
                {item.label.length > item.name.length && (
                  <span className="text-ink-soft">
                    {item.label.slice(item.name.length)}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
