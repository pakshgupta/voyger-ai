"use client";

import { formatDistanceToNow } from "date-fns";
import { MessageSquarePlus, Trash2 } from "lucide-react";

import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { ConversationSummary } from "../types";

interface ConversationListProps {
  conversations?: ConversationSummary[];
  selectedId: string | null;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (conversation: ConversationSummary) => void;
}

export function ConversationList({
  conversations,
  selectedId,
  isLoading,
  isError,
  onRetry,
  onSelect,
  onNew,
  onDelete,
}: ConversationListProps) {
  return (
    <div className="flex h-full flex-col">
      <Button variant="outline" className="w-full" onClick={onNew}>
        <MessageSquarePlus /> New chat
      </Button>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <div aria-busy className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="We couldn't load your chats"
            description="Try again in a moment."
            onRetry={onRetry}
            className="rounded-2xl py-8"
          />
        ) : !conversations?.length ? (
          <p className="px-1 text-sm text-ink-soft">
            Your conversations will appear here.
          </p>
        ) : (
          <ul className="space-y-1">
            {conversations.map((c) => {
              const active = c._id === selectedId;

              return (
                <li key={c._id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onSelect(c._id)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "w-full rounded-xl px-3 py-2.5 pr-10 text-left outline-none transition-colors",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      active
                        ? "bg-ocean-50 text-ocean-800"
                        : "hover:bg-paper-deep",
                    )}
                  >
                    <span className="block truncate text-sm font-semibold">
                      {c.title}
                    </span>
                    <span className="caption">
                      {formatDistanceToNow(new Date(c.lastMessageAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </button>

                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Delete conversation: ${c.title}`}
                    onClick={() => onDelete(c)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-ink-mute hover:text-brick-700"
                  >
                    <Trash2 />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
