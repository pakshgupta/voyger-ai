import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type {
  ConversationDetail,
  SendMessageBody,
} from "@/features/companion/types";
import { companionService } from "@/services/companion";

export const companionKeys = {
  all: ["companion"] as const,
  list: () => [...companionKeys.all, "list"] as const,
  detail: (id: string) => [...companionKeys.all, "detail", id] as const,
};

export function useConversations() {
  return useQuery({
    queryKey: companionKeys.list(),

    queryFn: companionService.conversations,
  });
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: companionKeys.detail(id ?? ""),

    queryFn: () => companionService.conversation(id as string),

    enabled: !!id,

    // A missing or foreign conversation is a definite answer; don't retry it.
    retry: (count, error) =>
      (error as { response?: { status?: number } }).response?.status !== 404 &&
      count < 1,
  });
}

/**
 * Sends one message. A model call is paid and slow, so it is never retried
 * automatically; the UI offers an explicit "Try again" instead.
 */
export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: SendMessageBody) => companionService.send(body),

    retry: false,

    onSuccess(result, variables) {
      const now = new Date().toISOString();
      const userMessage = {
        _id: `${result.messageId}-q`,
        role: "user" as const,
        content: variables.message,
        // Same instant as the exchange was saved, just before the reply.
        createdAt: new Date(+new Date(result.createdAt) - 1).toISOString(),
      };
      const reply = {
        _id: result.messageId,
        role: "assistant" as const,
        content: result.message,
        createdAt: result.createdAt,
      };

      // Show the exchange immediately; the list refetch updates titles.
      queryClient.setQueryData<ConversationDetail>(
        companionKeys.detail(result.conversationId),
        (existing) => ({
          conversation: existing?.conversation ?? {
            _id: result.conversationId,
            title: variables.message.slice(0, 60),
            tripId: variables.tripId ?? null,
            lastMessageAt: now,
          },
          messages: [...(existing?.messages ?? []), userMessage, reply],
        }),
      );

      void queryClient.invalidateQueries({ queryKey: companionKeys.list() });
    },
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => companionService.remove(id),

    onSuccess(_data, id) {
      queryClient.removeQueries({ queryKey: companionKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: companionKeys.list() });
    },
  });
}
