import type {
  ConversationDetail,
  ConversationSummary,
  SendMessageBody,
  SendMessageResult,
} from "@/features/companion/types";

import { request } from "../api";

/** The companion may call tools and several models before answering. */
const AI_TIMEOUT = { timeout: 120_000 };

export const companionService = {
  send(body: SendMessageBody) {
    return request.post<SendMessageResult, SendMessageBody>(
      "/ai/companion",
      body,
      AI_TIMEOUT,
    );
  },

  conversations() {
    return request.get<ConversationSummary[]>("/conversations");
  },

  conversation(id: string) {
    return request.get<ConversationDetail>(`/conversations/${id}`);
  },

  remove(id: string) {
    return request.delete<unknown>(`/conversations/${id}`);
  },
};
