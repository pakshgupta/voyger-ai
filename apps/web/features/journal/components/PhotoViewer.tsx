"use client";

import { format, parseISO } from "date-fns";
import { Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

import type { JournalDay } from "../lib/journey";
import { photoUrl } from "../lib/photos";
import type { PhotoPatch, TripPhoto } from "../types";

/** Every place on the trip, grouped by day, for "where was this?". */
export function PlaceOptions({ days }: { days: JournalDay[] }) {
  return (
    <>
      <option value="">Not sure yet</option>
      {days.map((day) => (
        <optgroup key={day.id} label={`Day ${day.dayNumber} · ${day.title}`}>
          {day.stops.map((stop) => (
            <option key={stop.id} value={stop.id}>
              {stop.time} {stop.title}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}

export function PhotoViewer({
  photo,
  days,
  canDelete,
  onClose,
  onChange,
  onDelete,
}: {
  photo: TripPhoto | null;
  days: JournalDay[];
  /** Your own photo, or any photo on a trip you planned. */
  canDelete: (photo: TripPhoto) => boolean;
  onClose: () => void;
  onChange: (photo: TripPhoto, patch: PhotoPatch) => void;
  onDelete: (photo: TripPhoto) => void;
}) {
  const by =
    photo?.mine === false && photo.addedBy ? `Added by ${photo.addedBy}` : null;
  const taken = photo?.takenAt
    ? `Taken ${format(parseISO(photo.takenAt), "EEEE d MMMM, HH:mm")}`
    : null;

  return (
    <Dialog open={photo !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={photo?.caption || "Photo"}
        description={[taken, by].filter(Boolean).join(" · ") || undefined}
        className="max-w-3xl"
      >
        {photo && (
          <Details
            key={photo._id}
            photo={photo}
            days={days}
            canDelete={canDelete(photo)}
            onChange={onChange}
            onDelete={(p) => {
              onDelete(p);
              onClose();
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Details({
  photo,
  days,
  canDelete,
  onChange,
  onDelete,
}: {
  photo: TripPhoto;
  days: JournalDay[];
  canDelete: boolean;
  onChange: (photo: TripPhoto, patch: PhotoPatch) => void;
  onDelete: (photo: TripPhoto) => void;
}) {
  const [caption, setCaption] = useState(photo.caption ?? "");

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-2xl bg-ink">
        {photo.type === "video" ? (
          <video src={photo.secureUrl} controls className="max-h-[60dvh] w-full" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl(photo.secureUrl, { w: 1600, crop: "limit" })}
            alt={photo.caption ?? ""}
            className="mx-auto max-h-[60dvh] w-auto object-contain"
          />
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Caption"
          hint={photo.mine === false ? "Only whoever added it can change this." : undefined}
        >
          {(props) => (
            <Input
              {...props}
              readOnly={photo.mine === false}
              maxLength={300}
              placeholder="Say something about it"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              onBlur={() => {
                const next = caption.trim() || null;
                if (next !== photo.caption) onChange(photo, { caption: next });
              }}
            />
          )}
        </Field>

        <Field label="Where was this?">
          {(props) => (
            <NativeSelect
              {...props}
              value={photo.activityId ?? ""}
              onChange={(e) =>
                onChange(photo, { activityId: e.target.value || null })
              }
            >
              <PlaceOptions days={days} />
            </NativeSelect>
          )}
        </Field>
      </div>

      {canDelete && (
        <div className="flex justify-between gap-2">
          <Button variant="ghost" className="text-brick-700" onClick={() => onDelete(photo)}>
            <Trash2 /> Delete photo
          </Button>
        </div>
      )}
    </div>
  );
}
