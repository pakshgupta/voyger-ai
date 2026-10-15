"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

import { shrinkPhoto } from "@/features/journal/lib/photos";
import type { PhotoPatch, TripPhoto } from "@/features/journal/types";
import type { CreateMemoryBody } from "@/features/memories/types";
import { mediaService } from "@/services/media";
import { memoryService } from "@/services/memory";

import { memoryKeys } from "../memory/keys";

export const mediaKeys = {
  all: ["media"] as const,
  list: () => [...mediaKeys.all, "list"] as const,
  trip: (tripId: string) => [...mediaKeys.all, "trip", tripId] as const,
  notes: (tripId: string) => [...memoryKeys.all, "trip", tripId] as const,
};

export function useTripPhotos(tripId: string | null) {
  return useQuery({
    queryKey: mediaKeys.trip(tripId ?? ""),
    queryFn: () => mediaService.forTrip(tripId!),
    enabled: Boolean(tripId),
  });
}

/** All photos, for album covers on the Memories page. */
export function useAllPhotos() {
  return useQuery({ queryKey: mediaKeys.list(), queryFn: mediaService.all });
}

export function useTripNotes(tripId: string | null) {
  return useQuery({
    queryKey: mediaKeys.notes(tripId ?? ""),
    queryFn: () => memoryService.forTrip(tripId!),
    enabled: Boolean(tripId),
  });
}

export function useAddNote(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: Pick<CreateMemoryBody, "observation" | "activityId">) =>
      memoryService.create({
        type: "episodic",
        source: "user",
        tags: [],
        tripId,
        ...body,
      }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: memoryKeys.all }),
  });
}

export function useDeleteNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => memoryService.remove(id),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: memoryKeys.all }),
  });
}

/** Applies a change to a trip's cached photos at once. */
function patchPhotos(
  queryClient: QueryClient,
  tripId: string,
  change: (photos: TripPhoto[]) => TripPhoto[],
) {
  queryClient.setQueryData<TripPhoto[]>(mediaKeys.trip(tripId), (photos) =>
    photos ? change(photos) : photos,
  );
}

export function useUpdatePhoto(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: PhotoPatch }) =>
      mediaService.update(id, patch),
    onMutate: ({ id, patch }) => {
      const before = queryClient.getQueryData<TripPhoto[]>(mediaKeys.trip(tripId));
      patchPhotos(queryClient, tripId, (photos) =>
        photos.map((p) => (p._id === id ? { ...p, ...patch } : p)),
      );
      return { before };
    },
    onError: (_e, _v, context) =>
      queryClient.setQueryData(mediaKeys.trip(tripId), context?.before),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: mediaKeys.all }),
  });
}

export function useDeletePhoto(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => mediaService.remove(id),
    onMutate: (id) => {
      const before = queryClient.getQueryData<TripPhoto[]>(mediaKeys.trip(tripId));
      patchPhotos(queryClient, tripId, (photos) => photos.filter((p) => p._id !== id));
      return { before };
    },
    onError: (_e, _v, context) =>
      queryClient.setQueryData(mediaKeys.trip(tripId), context?.before),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: mediaKeys.all }),
  });
}

export interface UploadItem {
  key: string;
  name: string;
  /** Local preview while it uploads. */
  preview: string;
  activityId: string | null;
  progress: number;
  status: "waiting" | "uploading" | "done" | "failed";
}

const CONCURRENCY = 3;

/**
 * Uploads photos for a trip a few at a time, with progress and a local
 * preview for each. Finished photos join the trip's cached list as they land.
 */
export function useUploadQueue(tripId: string) {
  const queryClient = useQueryClient();
  const [items, setItems] = useState<UploadItem[]>([]);
  // The queue lives in a ref; state mirrors it for rendering. Starting an
  // upload must never happen inside a state updater (React may run those
  // twice), so `pump` reads and writes the ref directly.
  const queue = useRef<UploadItem[]>([]);
  const files = useRef(new Map<string, File>());
  const running = useRef(0);

  const setQueue = useCallback((change: (list: UploadItem[]) => UploadItem[]) => {
    queue.current = change(queue.current);
    setItems(queue.current);
  }, []);

  const update = useCallback(
    (key: string, change: Partial<UploadItem>) =>
      setQueue((list) => list.map((i) => (i.key === key ? { ...i, ...change } : i))),
    [setQueue],
  );

  const pump = useCallback(() => {
    const free = CONCURRENCY - running.current;
    const next = queue.current
      .filter((i) => i.status === "waiting")
      .slice(0, Math.max(0, free));
    if (!next.length) return;

    const starting = new Set(next.map((n) => n.key));
    setQueue((list) =>
      list.map((i) => (starting.has(i.key) ? { ...i, status: "uploading" } : i)),
    );

    for (const item of next) {
      running.current += 1;
      const file = files.current.get(item.key)!;

      void shrinkPhoto(file)
        .then((blob) =>
          mediaService.upload(
            {
              file: blob,
              // A re-encoded photo is a JPEG now.
              fileName:
                blob === file ? file.name : file.name.replace(/\.\w+$/, "") + ".jpg",
              tripId,
              activityId: item.activityId,
              // Phones keep the capture time as the file's modified time.
              takenAt: file.lastModified ? new Date(file.lastModified) : null,
            },
            (fraction) => update(item.key, { progress: fraction }),
          ),
        )
        .then((photo) => {
          update(item.key, { status: "done", progress: 1 });
          patchPhotos(queryClient, tripId, (photos) => [...photos, photo]);
          void queryClient.invalidateQueries({ queryKey: mediaKeys.list() });
        })
        .catch(() => update(item.key, { status: "failed" }))
        .finally(() => {
          running.current -= 1;
          files.current.delete(item.key);
          pump();
        });
    }
  }, [queryClient, setQueue, tripId, update]);

  const add = useCallback(
    (picked: File[], activityId: string | null) => {
      const added = picked.map((file) => {
        const key = `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`;
        files.current.set(key, file);
        return {
          key,
          name: file.name,
          preview: URL.createObjectURL(file),
          activityId,
          progress: 0,
          status: "waiting" as const,
        };
      });

      setQueue((list) => [...list, ...added]);
      pump();
    },
    [pump, setQueue],
  );

  // Finished uploads leave the tray after a moment.
  useEffect(() => {
    if (!items.some((i) => i.status === "done")) return;
    const timer = window.setTimeout(() => {
      for (const i of queue.current) {
        if (i.status === "done") URL.revokeObjectURL(i.preview);
      }
      setQueue((list) => list.filter((i) => i.status !== "done"));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [items, setQueue]);

  const dismissFailed = () => {
    for (const i of queue.current) {
      if (i.status === "failed") URL.revokeObjectURL(i.preview);
    }
    setQueue((list) => list.filter((i) => i.status !== "failed"));
  };

  return { items, add, dismissFailed };
}
