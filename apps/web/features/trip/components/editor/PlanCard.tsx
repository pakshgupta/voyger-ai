"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Clock,
  EyeOff,
  GripVertical,
  MoreHorizontal,
  Pin,
  PinOff,
  Repeat,
  RotateCcw,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { motion } from "motion/react";
import { DropdownMenu } from "radix-ui";

import { VenuePhoto } from "@/features/planner/components/VenuePhoto";
import type { Venue } from "@/features/planner/lib/picks";
import { cn } from "@/lib/utils";

import { durationLabel, formatClock, type PlanItem } from "../../lib/day-layout";

const DURATIONS = [30, 45, 60, 90, 120, 180, 240];

const MENU_ITEM =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-foreground outline-none data-[highlighted]:bg-paper-deep data-[disabled]:cursor-default data-[disabled]:opacity-50";
const MENU =
  "z-50 min-w-56 rounded-2xl border border-line bg-popover p-1.5 shadow-lift";

export interface PlanCardActions {
  onPin: (item: PlanItem) => void;
  onUnpin: (item: PlanItem) => void;
  onDuration: (item: PlanItem, minutes: number) => void;
  onMoveDay: (item: PlanItem, dayId: string) => void;
  onNudge: (item: PlanItem, direction: -1 | 1) => void;
  onSwap: (item: PlanItem) => void;
  onSkip: (item: PlanItem, skipped: boolean) => void;
  onRemove: (item: PlanItem) => void;
}

export interface PlanCardProps extends PlanCardActions {
  item: PlanItem;
  venue?: Venue;
  clashTitle?: string;
  otherDays: { id: string; label: string }[];
  isFirst: boolean;
  isLast: boolean;
  /** Times shown with "~" are worked out, not promised. */
  disabled?: boolean;
}

function TimeLabel({ item }: { item: PlanItem }) {
  const pinned = item.pinnedAt !== null;

  return (
    <div className="w-12 shrink-0 pt-0.5 text-right sm:w-[4.5rem]">
      <motion.p
        key={item.start}
        initial={{ opacity: 0.2, y: -3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className={cn(
          "text-[0.9375rem] leading-tight tabular-nums sm:font-display sm:text-lg",
          pinned ? "font-semibold text-foreground" : "font-medium text-ink-soft",
        )}
      >
        {pinned ? "" : <span aria-hidden>~</span>}
        {formatClock(item.start)}
      </motion.p>
      <p
        className={cn(
          "mt-0.5 items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-ink-mute",
          // "~" already says "about" on a phone; a pin still shows.
          pinned ? "inline-flex" : "hidden sm:inline-flex",
        )}
      >
        {pinned ? (
          <>
            <Pin className="size-3 text-sunset-700" aria-hidden /> Pinned
          </>
        ) : (
          "About"
        )}
      </p>
      <span className="sr-only">
        {pinned
          ? `Pinned at ${formatClock(item.start)}`
          : `About ${formatClock(item.start)}, flexible`}
      </span>
    </div>
  );
}

export function PlanCard({
  item,
  venue,
  clashTitle,
  otherDays,
  isFirst,
  isLast,
  disabled,
  ...actions
}: PlanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled });

  const { activity } = item;
  const skipped = !item.active;
  const mine = activity.source === "user";

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("relative list-none", isDragging && "z-20")}
    >
      <motion.article
        layout={isDragging ? false : "position"}
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 40 }}
        className={cn(
          "group flex items-start gap-2 rounded-xl border bg-card p-2.5 transition-shadow sm:gap-4 sm:p-4",
          isDragging
            ? "border-ocean-300 shadow-lift ring-2 ring-ocean-200"
            : clashTitle
              ? "border-sunset-300"
              : "border-line hover:border-line-strong",
          skipped && "bg-card/60",
        )}
      >
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={`Move ${item.title}`}
          disabled={disabled}
          className="-ml-1 mt-0.5 grid size-7 shrink-0 cursor-grab sm:size-9 touch-none place-items-center rounded-lg text-ink-mute outline-none transition-colors hover:bg-paper-deep hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing disabled:invisible"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" aria-hidden />
        </button>

        <TimeLabel item={item} />

        <div className={cn("min-w-0 flex-1", skipped && "opacity-60")}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-ink-mute">
            {mine ? (
              <span className="inline-flex items-center gap-1 text-lagoon-700">
                <User className="size-3" aria-hidden /> Your plan
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-sunset-700">
                <Sparkles className="size-3" aria-hidden /> Voyager&apos;s idea
              </span>
            )}
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" aria-hidden />
              {durationLabel(item.duration)}
            </span>
            {skipped && (
              <span className="rounded-full bg-paper-deep px-2 py-0.5 text-ink-soft">
                Skipped
              </span>
            )}
          </div>

          <h4
            className={cn(
              "mt-1 text-[0.9375rem] font-semibold leading-snug",
              skipped && "line-through decoration-ink-mute",
            )}
          >
            {item.title}
          </h4>

          {activity.description && !skipped && (
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-soft">
              {activity.description}
            </p>
          )}

          {clashTitle && !skipped && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-sunset-50 px-2 py-1 text-xs font-semibold text-sunset-800">
              <AlertTriangle className="size-3.5" aria-hidden />
              Overlaps with {clashTitle}
            </p>
          )}
        </div>

        {venue?.photoUrl && (
          <VenuePhoto
            src={venue.photoUrl}
            kind={venue.kind}
            className={cn(
              "hidden size-20 shrink-0 rounded-xl sm:block",
              skipped && "opacity-50 grayscale",
            )}
          />
        )}

        {!disabled && (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                aria-label={`Options for ${item.title}`}
                className="-mr-1 grid size-9 shrink-0 place-items-center rounded-lg text-ink-soft outline-none transition-colors hover:bg-paper-deep hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <MoreHorizontal className="size-5" aria-hidden />
              </button>
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content align="end" sideOffset={6} className={MENU}>
                {item.pinnedAt === null ? (
                  <DropdownMenu.Item
                    className={MENU_ITEM}
                    onSelect={() => actions.onPin(item)}
                  >
                    <Pin className="size-4 text-ink-soft" aria-hidden /> Pin a
                    time…
                  </DropdownMenu.Item>
                ) : (
                  <>
                    <DropdownMenu.Item
                      className={MENU_ITEM}
                      onSelect={() => actions.onPin(item)}
                    >
                      <Pin className="size-4 text-ink-soft" aria-hidden />{" "}
                      Change time…
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      className={MENU_ITEM}
                      onSelect={() => actions.onUnpin(item)}
                    >
                      <PinOff className="size-4 text-ink-soft" aria-hidden />{" "}
                      Let it flow
                    </DropdownMenu.Item>
                  </>
                )}

                <DropdownMenu.Sub>
                  <DropdownMenu.SubTrigger className={MENU_ITEM}>
                    <Clock className="size-4 text-ink-soft" aria-hidden /> How
                    long
                  </DropdownMenu.SubTrigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.SubContent className={MENU} sideOffset={4}>
                      <DropdownMenu.RadioGroup
                        value={String(item.duration)}
                        onValueChange={(v) => actions.onDuration(item, Number(v))}
                      >
                        {DURATIONS.map((m) => (
                          <DropdownMenu.RadioItem
                            key={m}
                            value={String(m)}
                            className={cn(
                              MENU_ITEM,
                              "data-[state=checked]:font-semibold data-[state=checked]:text-ocean-800",
                            )}
                          >
                            {durationLabel(m)}
                          </DropdownMenu.RadioItem>
                        ))}
                      </DropdownMenu.RadioGroup>
                    </DropdownMenu.SubContent>
                  </DropdownMenu.Portal>
                </DropdownMenu.Sub>

                <DropdownMenu.Item
                  className={MENU_ITEM}
                  disabled={isFirst}
                  onSelect={() => actions.onNudge(item, -1)}
                >
                  <ArrowUp className="size-4 text-ink-soft" aria-hidden />{" "}
                  Earlier
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className={MENU_ITEM}
                  disabled={isLast}
                  onSelect={() => actions.onNudge(item, 1)}
                >
                  <ArrowDown className="size-4 text-ink-soft" aria-hidden />{" "}
                  Later
                </DropdownMenu.Item>

                {otherDays.length > 0 && (
                  <DropdownMenu.Sub>
                    <DropdownMenu.SubTrigger className={MENU_ITEM}>
                      <CalendarDays
                        className="size-4 text-ink-soft"
                        aria-hidden
                      />{" "}
                      Move to another day
                    </DropdownMenu.SubTrigger>
                    <DropdownMenu.Portal>
                      <DropdownMenu.SubContent
                        className={cn(MENU, "max-h-72 overflow-y-auto")}
                        sideOffset={4}
                      >
                        {otherDays.map((d) => (
                          <DropdownMenu.Item
                            key={d.id}
                            className={MENU_ITEM}
                            onSelect={() => actions.onMoveDay(item, d.id)}
                          >
                            {d.label}
                          </DropdownMenu.Item>
                        ))}
                      </DropdownMenu.SubContent>
                    </DropdownMenu.Portal>
                  </DropdownMenu.Sub>
                )}

                <DropdownMenu.Item
                  className={MENU_ITEM}
                  onSelect={() => actions.onSwap(item)}
                >
                  <Repeat className="size-4 text-ink-soft" aria-hidden /> Swap
                  for something else…
                </DropdownMenu.Item>

                <DropdownMenu.Separator className="my-1 h-px bg-line" />

                <DropdownMenu.Item
                  className={MENU_ITEM}
                  onSelect={() => actions.onSkip(item, !skipped)}
                >
                  {skipped ? (
                    <>
                      <RotateCcw className="size-4 text-ink-soft" aria-hidden />{" "}
                      Bring it back
                    </>
                  ) : (
                    <>
                      <EyeOff className="size-4 text-ink-soft" aria-hidden />{" "}
                      Skip it
                    </>
                  )}
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className={cn(MENU_ITEM, "text-brick-700")}
                  onSelect={() => actions.onRemove(item)}
                >
                  <Trash2 className="size-4" aria-hidden /> Remove
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )}
      </motion.article>
    </li>
  );
}
