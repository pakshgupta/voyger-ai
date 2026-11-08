"use client";

import {
  closestCorners,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { format } from "date-fns";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { venueFor, type Venue } from "@/features/planner/lib/picks";
import { calendarDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  useAddPlan,
  useRemovePlan,
  useSaveDayLayout,
  useUpdatePlan,
} from "@/queries/trip";

import {
  bySlot,
  dayItems,
  durationLabel,
  formatClock,
  layoutBody,
  reflow,
  releaseReordered,
  SLOTS,
  slotOf,
  type PlanItem,
} from "../../lib/day-layout";
import type { FlatDay } from "../../lib/itinerary";
import type { TimeOfDay } from "../../types";
import { AddPlanDialog, type PlanDraft } from "./AddPlanDialog";
import { DayRibbon } from "./DayRibbon";
import { PinTimeDialog } from "./PinTimeDialog";
import { PlanCard, type PlanCardActions } from "./PlanCard";
import { SLOT_LOOK } from "./slot-look";

const SLOT_INDEX = Object.fromEntries(SLOTS.map((s, i) => [s.id, i])) as Record<
  TimeOfDay,
  number
>;
const SLOT_PREFIX = "slot:";

/** Keeps the flat list grouped morning to night, preserving order within. */
const grouped = (items: PlanItem[]) =>
  items
    .map((item, index) => ({ item, index }))
    .sort(
      (a, b) =>
        SLOT_INDEX[a.item.timeOfDay] - SLOT_INDEX[b.item.timeOfDay] ||
        a.index - b.index,
    )
    .map(({ item }) => item);

const signature = (items: PlanItem[]) =>
  items.map((i) => `${i.id}:${i.timeOfDay}`).join();

const dayLabel = (day: FlatDay) =>
  `Day ${day.dayNumber} · ${format(calendarDate(day.date), "EEE d MMM")}`;

function SlotBand({
  slot,
  items,
  children,
  onAdd,
}: {
  slot: (typeof SLOTS)[number];
  items: PlanItem[];
  children: React.ReactNode;
  onAdd: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `${SLOT_PREFIX}${slot.id}` });
  const look = SLOT_LOOK[slot.id];
  const busy = items
    .filter((i) => i.active)
    .reduce((sum, i) => sum + i.duration, 0);

  return (
    <section
      ref={setNodeRef}
      aria-label={slot.label}
      className={cn(
        "rounded-2xl bg-gradient-to-b to-transparent p-3 transition-colors sm:p-4",
        look.band,
        isOver && "ring-2 ring-ocean-300",
      )}
    >
      <header className="mb-3 flex items-center gap-2 px-1">
        <look.Icon className={cn("size-5", look.tone)} aria-hidden />
        <h3 className="font-display text-lg font-medium">{slot.label}</h3>
        <span className="text-xs text-ink-mute">
          {items.length ? durationLabel(busy) + " planned" : slot.hint}
        </span>
        <Button
          variant="ghost"
          size="xs"
          className="ml-auto"
          onClick={onAdd}
          aria-label={`Add to the ${slot.label.toLowerCase()}`}
        >
          <Plus /> Add
        </Button>
      </header>

      {items.length ? (
        children
      ) : (
        <button
          type="button"
          onClick={onAdd}
          className="flex w-full items-center justify-center rounded-2xl border border-dashed border-line-strong bg-card/40 px-4 py-5 text-sm text-ink-soft outline-none transition-colors hover:border-ocean-300 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          A free {slot.label.toLowerCase()}. Drag a plan here or add one.
        </button>
      )}
    </section>
  );
}

/**
 * One day of a saved trip, shaped by the traveler: drag plans between parts
 * of the day, pin times, change how long things take, swap, skip, move to
 * another day or add your own. Changes save as you go, with an undo.
 */
export function DayEditor({
  tripId,
  day,
  days,
  venues,
  ideas,
}: {
  tripId: string;
  day: FlatDay;
  days: FlatDay[];
  venues: Venue[];
  ideas: Venue[];
}) {
  const serverItems = useMemo(() => dayItems(day.activities), [day.activities]);
  const [draft, setDraft] = useState<PlanItem[] | null>(null);
  const [dragging, setDragging] = useState<PlanItem[] | null>(null);

  const [pinning, setPinning] = useState<PlanItem | null>(null);
  const [adding, setAdding] = useState<TimeOfDay | null>(null);
  const [swapping, setSwapping] = useState<PlanItem | null>(null);

  const save = useSaveDayLayout(tripId);
  const add = useAddPlan(tripId);
  const update = useUpdatePlan(tripId);
  const remove = useRemovePlan(tripId);

  const shown = dragging ?? draft ?? serverItems;
  const groups = bySlot(shown);
  const otherDays = days
    .filter((d) => d._id !== day._id)
    .map((d) => ({ id: d._id, label: dayLabel(d) }));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  /** Lays out `next`, shows it at once and saves it. */
  const commit = (next: PlanItem[], message: string, undoable = true) => {
    const before = draft ?? serverItems;
    const laid = reflow(releaseReordered(serverItems, grouped(next)));
    setDraft(laid);

    save.mutate(
      { dayId: day._id, body: layoutBody(laid) },
      {
        onSuccess: () =>
          toast(message, {
            action: undoable
              ? { label: "Undo", onClick: () => commit(before, "Undone", false) }
              : undefined,
          }),
        onError: () => toast.error("That change didn't save. Try again?"),
        onSettled: () => setDraft(null),
      },
    );
  };

  const replace = (item: PlanItem, changes: Partial<PlanItem>) =>
    (draft ?? serverItems).map((i) => (i.id === item.id ? { ...i, ...changes } : i));

  const findSlot = (id: string, list: PlanItem[]): TimeOfDay | undefined =>
    id.startsWith(SLOT_PREFIX)
      ? (id.slice(SLOT_PREFIX.length) as TimeOfDay)
      : list.find((i) => i.id === id)?.timeOfDay;

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || !dragging) return;
    const from = findSlot(String(active.id), dragging);
    const to = findSlot(String(over.id), dragging);
    if (!from || !to || from === to) return;

    setDragging((list) => {
      if (!list) return list;
      const rest = list.filter((i) => i.id !== active.id);
      const moving = list.find((i) => i.id === active.id)!;
      // Dropped into another part of the day: it flows there.
      const moved = { ...moving, timeOfDay: to, pinnedAt: null };

      // Over a plan: go before it. Over a band: go at the end of it.
      let at = rest.findIndex((i) => i.id === over.id);
      if (at === -1) {
        const later = rest.findIndex(
          (i) => SLOT_INDEX[i.timeOfDay] > SLOT_INDEX[to],
        );
        at = later === -1 ? rest.length : later;
      }

      return [...rest.slice(0, at), moved, ...rest.slice(at)];
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const list = dragging;
    setDragging(null);
    if (!list) return;

    let next = list;
    if (over && !String(over.id).startsWith(SLOT_PREFIX) && active.id !== over.id) {
      const from = list.findIndex((i) => i.id === active.id);
      const to = list.findIndex((i) => i.id === over.id);
      if (from !== -1 && to !== -1 && list[to]!.timeOfDay === list[from]!.timeOfDay) {
        next = arrayMove(list, from, to);
      }
    }

    const original = draft ?? serverItems;
    if (signature(grouped(next)) === signature(original)) return;

    const moved = next.find((i) => i.id === active.id)!;
    const wasPinned = original.find((i) => i.id === active.id)?.pinnedAt !== null;
    commit(
      next,
      wasPinned && moved.pinnedAt === null
        ? `${moved.title} unpinned and moved`
        : `${moved.title} moved`,
    );
  };

  const actions: PlanCardActions = {
    onPin: setPinning,
    onUnpin: (item) =>
      commit(replace(item, { pinnedAt: null, anchor: item.start }), `${item.title} will flow with the day`),
    onDuration: (item, minutes) =>
      commit(replace(item, { duration: minutes }), `${item.title}: ${durationLabel(minutes)}`),
    onNudge: (item, direction) => {
      const list = draft ?? serverItems;
      const index = list.findIndex((i) => i.id === item.id);
      const neighbour = list[index + direction];
      if (!neighbour) return;

      // Crossing into the next part of the day joins it.
      const next =
        neighbour.timeOfDay === item.timeOfDay
          ? arrayMove(list, index, index + direction)
          : list.map((i) =>
              i.id === item.id
                ? { ...i, timeOfDay: neighbour.timeOfDay, pinnedAt: null }
                : i,
            );
      commit(next, `${item.title} moved ${direction < 0 ? "earlier" : "later"}`);
    },
    onMoveDay: (item, targetId) => {
      const target = days.find((d) => d._id === targetId);
      if (!target) return;
      const targetItems = dayItems(target.activities);
      const moved = { ...item, anchor: null };
      const laid = reflow(
        releaseReordered(targetItems, grouped([...targetItems, moved])),
      );

      setDraft((draft ?? serverItems).filter((i) => i.id !== item.id));
      save.mutate(
        { dayId: targetId, body: layoutBody(laid) },
        {
          onSuccess: () => toast(`${item.title} moved to ${dayLabel(target)}`),
          onError: () => toast.error("That change didn't save. Try again?"),
          onSettled: () => setDraft(null),
        },
      );
    },
    onSwap: setSwapping,
    onSkip: (item, skipped) => {
      setDraft(reflow(replace(item, { active: !skipped })));
      update.mutate(
        { id: item.id, patch: { status: skipped ? "skipped" : "planned" } },
        {
          onSuccess: () =>
            toast(skipped ? `Skipping ${item.title}` : `${item.title} is back`, {
              action: {
                label: "Undo",
                onClick: () =>
                  update.mutate({
                    id: item.id,
                    patch: { status: skipped ? "planned" : "skipped" },
                  }),
              },
            }),
          onSettled: () => setDraft(null),
        },
      );
    },
    onRemove: (item) => {
      setDraft((draft ?? serverItems).filter((i) => i.id !== item.id));
      remove.mutate(item.id, {
        onSuccess: () =>
          toast(`Removed ${item.title}`, {
            action: {
              label: "Undo",
              onClick: () =>
                addPlan({
                  title: item.title,
                  description: item.activity.description ?? undefined,
                  timeOfDay: item.timeOfDay,
                  pinnedAt: item.pinnedAt,
                  duration: item.duration,
                }),
            },
          }),
        onSettled: () => setDraft(null),
      });
    },
  };

  const addPlan = (plan: PlanDraft) =>
    add.mutate(
      {
        dayId: day._id,
        plan: {
          title: plan.title,
          description: plan.description,
          timeOfDay: plan.pinnedAt === null ? plan.timeOfDay : slotOf(plan.pinnedAt),
          pinnedAt: plan.pinnedAt === null ? null : formatClock(plan.pinnedAt),
          duration: plan.duration,
        },
      },
      {
        onSuccess: () => toast(`Added ${plan.title}`),
        onError: () => toast.error("We couldn't add that. Try again?"),
      },
    );

  const flat = grouped(shown);

  return (
    <div className="space-y-5">
      <DayRibbon items={shown} />

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={() => setDragging(draft ?? serverItems)}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragging(null)}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              "To move a plan, press space or enter, use the arrow keys, then press space or enter again to drop it. Press escape to cancel.",
          },
        }}
      >
        <div className="space-y-3">
          {SLOTS.map((slot) => {
            const items = groups[slot.id];

            return (
              <SlotBand
                key={slot.id}
                slot={slot}
                items={items}
                onAdd={() => setAdding(slot.id)}
              >
                <SortableContext
                  items={items.map((i) => i.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <ol className="space-y-2.5">
                    {items.map((item) => (
                      <PlanCard
                        key={item.id}
                        item={item}
                        venue={venueFor(
                          {
                            title: item.title,
                            description: item.activity.description ?? "",
                          },
                          venues,
                        )}
                        clashTitle={
                          item.clashesWith
                            ? shown.find((i) => i.id === item.clashesWith)?.title
                            : undefined
                        }
                        otherDays={otherDays}
                        isFirst={flat[0]?.id === item.id}
                        isLast={flat.at(-1)?.id === item.id}
                        {...actions}
                      />
                    ))}
                  </ol>
                </SortableContext>
              </SlotBand>
            );
          })}
        </div>
      </DndContext>

      <PinTimeDialog
        item={pinning}
        onClose={() => setPinning(null)}
        onPin={(item, minutes) =>
          commit(
            replace(item, {
              pinnedAt: minutes,
              timeOfDay: slotOf(minutes),
            }),
            `${item.title} pinned at ${formatClock(minutes)}`,
          )
        }
      />

      <AddPlanDialog
        open={adding !== null || swapping !== null}
        onOpenChange={(open) => {
          if (!open) {
            setAdding(null);
            setSwapping(null);
          }
        }}
        mode={swapping ? "swap" : "add"}
        replacing={swapping?.title}
        initialSlot={adding ?? swapping?.timeOfDay ?? "morning"}
        ideas={ideas}
        onAdd={addPlan}
        onSwap={(title, description) => {
          const item = swapping;
          if (!item) return;
          update.mutate(
            { id: item.id, patch: { title, description: description ?? "" } },
            {
              onSuccess: () =>
                toast(`Swapped ${item.title} for ${title}`, {
                  action: {
                    label: "Undo",
                    onClick: () =>
                      update.mutate({
                        id: item.id,
                        patch: {
                          title: item.title,
                          description: item.activity.description ?? "",
                        },
                      }),
                  },
                }),
            },
          );
        }}
      />
    </div>
  );
}

