import type {
  DraftReflectionBody,
  Reflection,
  ReflectionDraft,
  SaveReflectionBody,
} from "@/features/memories/types";

import { request } from "../api";

const AI_TIMEOUT = { timeout: 120_000 };

export const reflectionService = {
  list() {
    return request.get<Reflection[]>("/reflection");
  },

  /** Voyager writes a draft from the traveler's notes. Nothing is saved. */
  draft(body: DraftReflectionBody) {
    return request.post<ReflectionDraft, DraftReflectionBody>(
      "/ai/reflection",
      body,
      AI_TIMEOUT,
    );
  },

  save(body: SaveReflectionBody) {
    return request.post<Reflection, SaveReflectionBody>("/reflection", body);
  },

  remove(id: string) {
    return request.delete<unknown>(`/reflection/${id}`);
  },
};
