"use client";

import * as React from "react";

import { Loader2 } from "lucide-react";

import { apiClient } from "@/services/api";
import { serverWake } from "@/services/api/server-wake";

/** Background ping: starts a sleeping server booting before anyone waits on it. */
function warmUp() {
  void apiClient
    .get("/health", { _silent: true } as Parameters<typeof apiClient.get>[1])
    .catch(() => undefined);
}

/**
 * A quiet note shown while the API wakes from sleep, so a slow first load
 * reads as "starting up", not "broken".
 */
export function ServerWakeNotice() {
  const waking = React.useSyncExternalStore(
    serverWake.subscribe,
    serverWake.isWaking,
    () => false,
  );

  React.useEffect(() => {
    warmUp();

    // Coming back to a tab left open for a while: wake the server early.
    const onVisible = () => {
      if (document.visibilityState === "visible" && serverWake.mayBeAsleep()) {
        warmUp();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  if (!waking) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex justify-center px-4"
    >
      <div className="pointer-events-auto flex max-w-md items-start gap-3 rounded-xl border border-line bg-card px-4 py-3 text-foreground shadow-lift">
        <Loader2
          className="mt-0.5 size-4 shrink-0 animate-spin text-ocean-600"
          aria-hidden
        />
        <div className="text-sm">
          <p className="font-semibold">Starting up Voyager's servers</p>
          <p className="mt-0.5 text-ink-soft">
            After a quiet spell this can take up to a minute. Your request is
            on its way, so there's no need to refresh.
          </p>
        </div>
      </div>
    </div>
  );
}
