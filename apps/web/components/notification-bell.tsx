"use client";

import { formatDistanceToNowStrict } from "date-fns";
import { Bell, BellRing, CheckCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { Popover } from "radix-ui";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
} from "@/queries/notification";
import type { Notification } from "@/types";

/** Where a notification's action leads inside the app, if anywhere. */
function hrefFor(notification: Notification): string | null {
  const action = notification.action;

  switch (action?.type) {
    case "trip":
      return ROUTES.TODAY;
    case "memory":
      return action.targetId
        ? `${ROUTES.MEMORIES}?reflect=${action.targetId}`
        : ROUTES.MEMORIES;
    case "external":
      return action.url;
    default:
      return null;
  }
}

type Permission = NotificationPermission | "unsupported";

function browserPermission(): Permission {
  return typeof window !== "undefined" && "Notification" in window
    ? window.Notification.permission
    : "unsupported";
}

/**
 * Shows unread notifications that arrive while the app is open as system
 * notifications, once the traveler has allowed it. Ones that were already
 * waiting when the app loaded are left to the bell.
 */
function useSystemAlerts(
  unread: number | undefined,
  list: Notification[] | undefined,
  refetchList: () => void,
  onOpen: (n: Notification) => void,
) {
  const [openedAt] = useState(() => Date.now());
  const announced = useRef(new Set<string>());
  const lastUnread = useRef<number | undefined>(undefined);

  // A rising count means something new arrived: fetch the list to see what.
  useEffect(() => {
    if (unread === undefined) return;
    if (lastUnread.current !== undefined && unread > lastUnread.current) {
      refetchList();
    }
    lastUnread.current = unread;
  }, [unread, refetchList]);

  useEffect(() => {
    if (!list || browserPermission() !== "granted") return;

    for (const n of list) {
      if (n.status !== "unread" || announced.current.has(n._id)) continue;
      if (new Date(n.createdAt).getTime() < openedAt) continue;

      announced.current.add(n._id);

      const alert = new window.Notification(n.title, {
        body: n.message,
        tag: n._id,
      });
      alert.onclick = () => {
        window.focus();
        onOpen(n);
      };
    }
  }, [list, onOpen, openedAt]);
}

/** Opens a notification: marks it read and follows its action. */
function useOpenNotification(afterOpen?: () => void) {
  const router = useRouter();
  const { mutate: markOneRead } = useMarkRead();

  return useCallback(
    (n: Notification) => {
      if (n.status === "unread") markOneRead(n._id);
      afterOpen?.();

      const href = hrefFor(n);
      if (!href) return;

      if (href.startsWith("/")) router.push(href);
      else window.open(href, "_blank", "noopener,noreferrer");
    },
    [markOneRead, router, afterOpen],
  );
}

/**
 * Watches for new notifications and raises system alerts. Mount once per
 * page (the shell does); it renders nothing.
 */
export function NotificationAlerts() {
  const unread = useUnreadCount();
  // Only fetched once the count says something arrived.
  const [wanted, setWanted] = useState(false);
  const list = useNotifications(wanted);
  const openNotification = useOpenNotification();

  const { refetch } = list;
  const fetchNew = useCallback(() => {
    setWanted(true);
    void refetch();
  }, [refetch]);

  useSystemAlerts(unread.data, list.data, fetchNew, openNotification);

  return null;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState<Permission>("unsupported");

  const unread = useUnreadCount();
  const list = useNotifications(open);
  const markAllRead = useMarkAllRead();

  useEffect(() => setPermission(browserPermission()), []);

  const close = useCallback(() => setOpen(false), []);
  const openNotification = useOpenNotification(close);

  const count = unread.data ?? 0;

  const askPermission = async () => {
    if (browserPermission() === "unsupported") return;
    setPermission(await window.Notification.requestPermission());
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          aria-label={
            count ? `Notifications, ${count} unread` : "Notifications"
          }
          className="relative grid size-10 place-items-center rounded-full text-ink-soft outline-none transition-colors hover:bg-paper-deep hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Bell className="size-5" aria-hidden />
          {count > 0 && (
            <span
              aria-hidden
              className="absolute right-1 top-1 grid min-w-[1.125rem] place-items-center rounded-full bg-sunset-600 px-1 text-[0.6875rem] font-bold leading-[1.125rem] text-white ring-2 ring-paper"
            >
              {count > 9 ? "9+" : count}
            </span>
          )}
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 flex max-h-[min(32rem,80dvh)] w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-line bg-popover shadow-lift"
        >
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 className="heading-3">Notifications</h2>
            {count > 0 && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => markAllRead.mutate()}
                loading={markAllRead.isPending}
              >
                <CheckCheck /> Mark all read
              </Button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            {list.isLoading ? (
              <p className="px-4 py-8 text-center text-sm text-ink-soft">
                Loading…
              </p>
            ) : list.isError ? (
              <p className="px-4 py-8 text-center text-sm text-ink-soft">
                We couldn&apos;t load your notifications.
              </p>
            ) : !list.data?.length ? (
              <div className="px-6 py-10 text-center">
                <BellRing
                  className="mx-auto size-6 text-ink-mute"
                  aria-hidden
                />
                <p className="mt-3 text-sm font-semibold">Nothing yet</p>
                <p className="mt-1 text-sm text-ink-soft">
                  Trip reminders land here: the evening before you go, and
                  your plan each morning.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {list.data.map((n) => {
                  const isUnread = n.status === "unread";

                  return (
                    <li key={n._id}>
                      <button
                        type="button"
                        onClick={() => openNotification(n)}
                        className="flex w-full gap-3 px-4 py-3 text-left outline-none transition-colors hover:bg-paper-deep focus-visible:bg-paper-deep"
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "mt-1.5 size-2 shrink-0 rounded-full",
                            isUnread ? "bg-sunset-600" : "bg-transparent",
                          )}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="sr-only">
                            {isUnread ? "Unread: " : ""}
                          </span>
                          <span
                            className={cn(
                              "block text-sm",
                              isUnread ? "font-semibold" : "font-medium",
                            )}
                          >
                            {n.title}
                          </span>
                          <span className="mt-0.5 block text-sm text-ink-soft">
                            {n.message}
                          </span>
                          <span className="caption mt-1 block">
                            {formatDistanceToNowStrict(new Date(n.createdAt), {
                              addSuffix: true,
                            })}
                            {n.action?.label && ` · ${n.action.label}`}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {permission === "default" && (
            <div className="border-t border-line bg-paper-deep/60 px-4 py-3">
              <p className="text-sm text-ink-soft">
                Get reminders as system notifications while Voyager is open.
              </p>
              <Button
                variant="outline"
                size="xs"
                className="mt-2"
                onClick={() => void askPermission()}
              >
                Turn on alerts
              </Button>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
