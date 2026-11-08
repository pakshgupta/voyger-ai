"use client";

import { ImagePlus, MapPin, PenLine, Quote, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { VenuePhoto } from "@/features/planner/components/VenuePhoto";
import { cn } from "@/lib/utils";
import type { UploadItem } from "@/queries/media";

import type { Stop } from "../lib/journey";
import { ACCEPT, isAccepted } from "../lib/photos";
import type { TripPhoto } from "../types";
import { Polaroid, tilt } from "./Polaroid";

/** A photo still on its way up: its local preview, fading in as it goes. */
function Uploading({ item }: { item: UploadItem }) {
  return (
    <div
      className="relative w-[168px] shrink-0 rounded-md bg-card p-1.5 pb-2 shadow-soft"
      style={{ transform: `rotate(${tilt(item.key)}deg)` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.preview}
        alt=""
        className={cn(
          "aspect-square w-full rounded-sm object-cover transition-opacity",
          item.status === "failed" ? "opacity-30 grayscale" : "opacity-60",
        )}
      />
      <span className="absolute inset-x-3 bottom-9 h-1.5 overflow-hidden rounded-full bg-white/70">
        <span
          className="block h-full rounded-full bg-ocean-600 transition-[width]"
          style={{ width: `${Math.round(item.progress * 100)}%` }}
        />
      </span>
      <p className="mt-1.5 px-0.5 text-xs font-semibold text-ink-soft">
        {item.status === "failed" ? "Didn't upload" : "Uploading…"}
      </p>
    </div>
  );
}

/**
 * One place in the journal: what was planned, the photos taken there and
 * anything written about it. Drop photos on it to add them here.
 */
export function StopEntry({
  stop,
  index,
  uploads,
  onAddPhotos,
  onOpenPhoto,
  onAddNote,
  onDeleteNote,
}: {
  stop: Stop;
  index: number;
  uploads: UploadItem[];
  onAddPhotos: (files: File[]) => void;
  onOpenPhoto: (photo: TripPhoto) => void;
  onAddNote: (text: string) => Promise<unknown>;
  onDeleteNote: (id: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const hasKeepsakes = stop.photos.length + uploads.length + stop.notes.length > 0;

  return (
    <li
      className={cn(
        "relative rounded-2xl p-4 transition-colors sm:p-5",
        over && "bg-ocean-50 ring-2 ring-ocean-300",
        stop.skipped && "opacity-60",
      )}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const files = [...e.dataTransfer.files].filter(isAccepted);
        if (files.length) onAddPhotos(files);
      }}
    >
      <div className="flex items-start gap-4">
        <div className="relative shrink-0">
          <VenuePhoto
            src={stop.venue?.photoUrl}
            kind={stop.venue?.kind ?? "place"}
            className="size-14 rounded-2xl sm:size-16"
          />
          <span className="absolute -left-2 -top-2 grid size-7 place-items-center rounded-full bg-ocean-700 text-xs font-bold text-white ring-4 ring-paper">
            {index}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-mute">
            {stop.time}
            {stop.skipped && " · Skipped"}
            {stop.position && (
              <MapPin className="ml-1.5 inline size-3 text-lagoon-600" aria-label="On the map" />
            )}
          </p>
          <h3 className="heading-3 mt-0.5">{stop.title}</h3>
          {!hasKeepsakes && stop.description && (
            <p className="mt-1 line-clamp-2 text-sm text-ink-soft">
              {stop.description}
            </p>
          )}
        </div>

        <div className="flex shrink-0 gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Write about ${stop.title}`}
            onClick={() => setWriting(true)}
          >
            <PenLine />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Add photos of ${stop.title}`}
            onClick={() => input.current?.click()}
          >
            <ImagePlus />
          </Button>
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            multiple
            hidden
            onChange={(e) => {
              const files = [...(e.target.files ?? [])].filter(isAccepted);
              if (files.length) onAddPhotos(files);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {(stop.photos.length > 0 || uploads.length > 0) && (
        <div className="-mx-4 mt-4 flex gap-4 overflow-x-auto px-4 pb-3 pt-2 [scrollbar-width:thin] sm:-mx-5 sm:px-5">
          {stop.photos.map((photo) => (
            <Polaroid key={photo._id} photo={photo} onOpen={onOpenPhoto} />
          ))}
          {uploads.map((item) => (
            <Uploading key={item.key} item={item} />
          ))}
        </div>
      )}

      {stop.notes.map((n) => (
        <figure
          key={n._id}
          className="group mt-3 flex gap-2 rounded-2xl bg-gold-100/50 px-4 py-3"
        >
          <Quote className="mt-0.5 size-4 shrink-0 text-gold-700" aria-hidden />
          <blockquote className="flex-1 font-display text-[1.0625rem] italic leading-relaxed">
            {n.observation}
          </blockquote>
          <button
            type="button"
            onClick={() => onDeleteNote(n._id)}
            aria-label="Delete this note"
            className="self-start rounded-md p-1 text-ink-mute opacity-0 outline-none transition-opacity hover:text-brick-700 focus-visible:opacity-100 group-hover:opacity-100"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </figure>
      ))}

      {writing && (
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!note.trim()) return;
            setSaving(true);
            void onAddNote(note.trim())
              .then(() => {
                setNote("");
                setWriting(false);
              })
              .finally(() => setSaving(false));
          }}
        >
          <Textarea
            autoFocus
            rows={3}
            maxLength={4000}
            aria-label={`What do you want to remember about ${stop.title}?`}
            placeholder="The light, a taste, who you were with, what someone said…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="font-display text-[1.0625rem] italic"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setWriting(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving} disabled={!note.trim()}>
              Keep this
            </Button>
          </div>
        </form>
      )}
    </li>
  );
}
