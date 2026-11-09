"use client";

import { isAxiosError } from "axios";
import { History, MapPin, MessageCircleOff } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AiUsageNote } from "@/components/ai-usage-note";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/core/EmptyState";
import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ROUTES } from "@/constants/routes";
import { requestErrorMessage } from "@/lib/errors";
import { useConversations, useDeleteConversation } from "@/queries/companion";
import { useDashboardTrips } from "@/queries/dashboard";

import { Composer } from "./components/Composer";
import { ConversationList } from "./components/ConversationList";
import { EmptyThread } from "./components/EmptyThread";
import { MessageBubble, TypingBubble } from "./components/MessageBubble";
import { useChat } from "./hooks/useChat";
import type { ConversationSummary } from "./types";

export default function CompanionPage() {
  const router = useRouter();
  const params = useSearchParams();
  const conversationId = params.get("c");
  const tripParam = params.get("trip");

  const conversations = useConversations();
  const trips = useDashboardTrips();
  const remove = useDeleteConversation();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [pendingDelete, setPendingDelete] =
    useState<ConversationSummary | null>(null);

  const openConversation = useCallback(
    (id: string) => router.replace(`${ROUTES.COMPANION}?c=${id}`),
    [router],
  );

  const chat = useChat({
    conversationId,
    tripId: tripParam,
    onConversationCreated: openConversation,
  });

  const tripTitles = useMemo(
    () => new Map((trips.data ?? []).map((t) => [t._id, t.title])),
    [trips.data],
  );
  const contextTripId =
    chat.conversation.data?.conversation.tripId ?? (conversationId ? null : tripParam);
  const contextTitle = contextTripId ? tripTitles.get(contextTripId) : undefined;

  // Keep the newest message in view.
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [chat.messages.length, chat.pending.length, chat.isSending]);

  const notFound =
    isAxiosError(chat.conversation.error) &&
    chat.conversation.error.response?.status === 404;

  const startNew = () => {
    setHistoryOpen(false);
    router.push(ROUTES.COMPANION);
  };

  const list = (
    <ConversationList
      conversations={conversations.data}
      selectedId={conversationId}
      isLoading={conversations.isLoading}
      isError={conversations.isError}
      onRetry={() => void conversations.refetch()}
      onSelect={(id) => {
        setHistoryOpen(false);
        router.push(`${ROUTES.COMPANION}?c=${id}`);
      }}
      onNew={startNew}
      onDelete={(c) => {
        remove.reset();
        setPendingDelete(c);
      }}
    />
  );

  const thread = (() => {
    if (conversationId && chat.conversation.isLoading) {
      return (
        <div aria-busy className="space-y-5">
          <span className="sr-only" role="status">
            Loading conversation
          </span>
          <Skeleton className="h-16 w-2/3" />
          <Skeleton className="ml-auto h-12 w-1/2" />
          <Skeleton className="h-24 w-3/4" />
        </div>
      );
    }

    if (notFound) {
      return (
        <EmptyState
          icon={<MessageCircleOff />}
          title="We couldn't find that conversation"
          description="It may have been deleted."
          action={<Button onClick={startNew}>Start a new chat</Button>}
        />
      );
    }

    if (conversationId && chat.conversation.isError) {
      return (
        <ErrorState
          title="We couldn't load this conversation"
          onRetry={() => void chat.conversation.refetch()}
        />
      );
    }

    if (chat.messages.length === 0 && chat.pending.length === 0) {
      return (
        <EmptyThread
          tripTitle={contextTitle}
          disabled={chat.isSending}
          onPick={chat.submit}
        />
      );
    }

    return (
      <div className="space-y-5">
        {chat.messages.map((m) => (
          <MessageBubble
            key={m._id}
            role={m.role}
            content={m.content}
            createdAt={m.createdAt}
          />
        ))}

        {chat.pending.map((m) => (
          <MessageBubble
            key={m.localId}
            role="user"
            content={m.content}
            status={m.status}
            error={m.error}
            onRetry={chat.retry}
          />
        ))}

        {chat.isSending && <TypingBubble />}
      </div>
    );
  })();

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-3 py-3 sm:px-6 md:py-6 lg:px-10">
        <div className="grid h-[calc(100dvh-10.5rem)] gap-4 md:h-[calc(100dvh-8rem)] lg:grid-cols-[17rem_minmax(0,1fr)]">
          <aside className="hidden rounded-2xl border border-line bg-card p-4 shadow-card lg:block">
            {list}
          </aside>

          <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-card/60 shadow-card">
            <header className="flex items-center justify-between gap-3 border-b border-line bg-card px-4 py-3">
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-semibold">
                  {chat.conversation.data?.conversation.title ?? "New conversation"}
                </h1>
                {contextTitle && (
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ocean-800">
                    <MapPin className="size-3.5" aria-hidden />
                    About {contextTitle}
                  </p>
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                className="lg:hidden"
                onClick={() => setHistoryOpen(true)}
              >
                <History /> History
              </Button>
            </header>

            <div
              role="log"
              aria-label="Conversation with Voyager"
              aria-live="polite"
              className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6"
            >
              {thread}
              <div ref={bottomRef} />
            </div>

            <Composer onSend={chat.submit} busy={chat.isSending} />
            <AiUsageNote className="self-end px-4 pb-2 sm:px-6" />
          </section>
        </div>
      </div>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent title="Your conversations" className="h-[70dvh] max-w-md">
          <div className="h-[calc(70dvh-9rem)]">{list}</div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <DialogContent
          title="Delete this conversation?"
          description="The messages are erased and Voyager won't remember them. This can't be undone."
          className="max-w-md"
        >
          {remove.isError && (
            <Alert variant="danger" className="mb-4">
              {requestErrorMessage(remove.error)}
            </Alert>
          )}

          {pendingDelete && (
            <p className="mb-6 truncate rounded-xl bg-paper-deep p-3 text-sm font-semibold">
              {pendingDelete.title}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              loading={remove.isPending}
              onClick={() =>
                pendingDelete &&
                remove.mutate(pendingDelete._id, {
                  onSuccess: () => {
                    if (pendingDelete._id === conversationId) startNew();
                    setPendingDelete(null);
                  },
                })
              }
            >
              Delete conversation
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
