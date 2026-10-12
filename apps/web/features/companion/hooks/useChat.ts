"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { requestErrorMessage } from "@/lib/errors";
import { useConversation, useSendMessage } from "@/queries/companion";

import type { PendingMessage } from "../types";

interface UseChatOptions {
  conversationId: string | null;
  /** Trip to talk about when this send starts a new conversation. */
  tripId: string | null;
  /** A send created a new conversation: navigate to it. */
  onConversationCreated: (id: string) => void;
}

/**
 * One conversation's messages plus the message currently in flight.
 *
 * The server stores an exchange only after Voyager has answered, so a failed
 * send leaves nothing behind. It stays here as `failed` until the traveler
 * retries, which sends it exactly once more.
 */
export function useChat({
  conversationId,
  tripId,
  onConversationCreated,
}: UseChatOptions) {
  const conversation = useConversation(conversationId);
  const send = useSendMessage();

  const [pending, setPending] = useState<PendingMessage[]>([]);

  // Which conversation is open now, for sends that finish after navigating.
  const currentId = useRef(conversationId);
  useEffect(() => {
    currentId.current = conversationId;
    setPending([]);
  }, [conversationId]);

  const submit = useCallback(
    (content: string) => {
      const localId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const idAtSend = conversationId;

      setPending([{ localId, content, status: "sending" }]);

      send.mutate(
        {
          message: content,
          ...(idAtSend ? { conversationId: idAtSend } : {}),
          ...(!idAtSend && tripId ? { tripId } : {}),
        },
        {
          onSuccess: (result) => {
            setPending((all) => all.filter((m) => m.localId !== localId));

            // Only follow a brand-new conversation if the traveler is still
            // on the "new chat" screen they sent it from.
            if (!idAtSend && currentId.current === null) {
              onConversationCreated(result.conversationId);
            }
          },
          onError: (error) =>
            setPending((all) =>
              all.map((m) =>
                m.localId === localId
                  ? { ...m, status: "failed", error: requestErrorMessage(error) }
                  : m,
              ),
            ),
        },
      );
    },
    [conversationId, tripId, send, onConversationCreated],
  );

  const retry = useCallback(() => {
    const failed = pending.find((m) => m.status === "failed");

    if (failed) submit(failed.content);
  }, [pending, submit]);

  return {
    conversation,
    messages: conversation.data?.messages ?? [],
    pending,
    isSending: send.isPending,
    submit,
    retry,
  };
}
