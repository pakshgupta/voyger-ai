"use client";

import { format, parseISO } from "date-fns";
import { Copy, Link2, LogOut, MessageCircle, UserMinus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { requestErrorMessage } from "@/lib/errors";
import {
  useCreateInvite,
  useRemoveMember,
  useRevokeInvite,
} from "@/queries/group";

import type { Group } from "../types";
import { Avatar } from "./Avatar";

const inviteText = (title: string, url: string) =>
  `Join our trip "${title}" on Voyager: see the plan, split costs and vote on what to do. ${url}`;

/**
 * Who is on the trip, and (for the owner) the invite link that brings more
 * people in. Like the family link, the link is shown once.
 */
export function Members({ group }: { group: Group }) {
  const router = useRouter();
  const tripId = group.trip.id;
  const isOwner = group.role === "owner";
  const create = useCreateInvite(tripId);
  const revoke = useRevokeInvite(tripId);
  const remove = useRemoveMember(tripId);
  const [url, setUrl] = useState<string | null>(null);

  const makeLink = () =>
    create.mutate(undefined, {
      onSuccess: ({ token }) =>
        setUrl(
          `${window.location.origin}${ROUTES.JOIN}?t=${encodeURIComponent(token)}`,
        ),
      onError: (error) => toast.error(requestErrorMessage(error)),
    });

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Invite link copied");
    } catch {
      toast.error("Couldn't copy; select the link and copy it instead.");
    }
  };

  const removeOne = (id: string, name: string, self: boolean) => {
    const question = self
      ? "Leave this trip? You'll stop seeing its plan, costs and polls."
      : `Remove ${name} from the trip?`;
    if (!window.confirm(question)) return;

    remove.mutate(id, {
      onSuccess: () => {
        if (self) {
          toast("You left the trip");
          router.replace(ROUTES.DASHBOARD);
        } else {
          toast(`${name} was removed`);
        }
      },
      onError: (error) => toast.error(requestErrorMessage(error)),
    });
  };

  return (
    <section aria-labelledby="people-heading" className="space-y-3">
      <h2 id="people-heading" className="text-base font-semibold">
        Who&apos;s going{" "}
        <span className="font-normal text-ink-soft">
          ({group.members.length})
        </span>
      </h2>

      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
        {group.members.map((m) => (
          <li key={m.id} className="flex items-center gap-3 px-4 py-2.5">
            <Avatar name={m.name} />
            <span className="min-w-0 flex-1 text-sm">
              <span className="font-semibold">{m.name}</span>
              {m.you && <span className="text-ink-soft"> (you)</span>}
              <span className="block text-xs text-ink-soft">
                {m.role === "owner" ? "Planned the trip" : "Joined"}
                {m.upiId && " · UPI saved"}
              </span>
            </span>
            {m.role !== "owner" && (isOwner || m.you) && (
              <Button
                size={m.you ? "xs" : "icon-xs"}
                variant="ghost"
                aria-label={m.you ? undefined : `Remove ${m.name}`}
                disabled={remove.isPending}
                onClick={() => removeOne(m.id, m.name, m.you)}
              >
                {m.you ? (
                  <>
                    <LogOut /> Leave
                  </>
                ) : (
                  <UserMinus />
                )}
              </Button>
            )}
          </li>
        ))}
      </ul>

      {isOwner && (
        <div className="space-y-3 rounded-xl border border-line bg-card p-4">
          <h3 className="text-sm font-semibold">Invite friends</h3>
          {url ? (
            <>
              <div className="flex items-center gap-2 rounded-lg bg-paper px-3 py-2">
                <Link2 className="size-4 shrink-0 text-ocean-700" aria-hidden />
                <input
                  readOnly
                  value={url}
                  aria-label="Invite link"
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={copy}>
                  <Copy /> Copy link
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(inviteText(group.trip.title, url))}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle /> Send on WhatsApp
                  </a>
                </Button>
              </div>
              <p className="caption">
                Anyone with this link can join, so send it to the group only.
                Voyager can&apos;t show it again.
              </p>
            </>
          ) : group.invite?.active ? (
            <p className="text-sm text-ink-soft">
              An invite link works until{" "}
              {format(parseISO(group.invite.expiresAt!), "d MMM yyyy")}. To send
              it again, make a new one; the old one will stop working.
            </p>
          ) : (
            <p className="text-sm text-ink-soft">
              Friends who join see the plan, add what they spend and vote on
              plans. Only you can change the itinerary.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {!url && (
              <Button size="sm" onClick={makeLink} loading={create.isPending}>
                <Link2 />{" "}
                {group.invite?.active ? "Make a new link" : "Make an invite link"}
              </Button>
            )}
            {(group.invite?.active || url) && (
              <Button
                size="sm"
                variant="ghost"
                loading={revoke.isPending}
                onClick={() =>
                  revoke.mutate(undefined, {
                    onSuccess: () => {
                      setUrl(null);
                      toast("The invite link is off");
                    },
                  })
                }
              >
                <X /> Turn the link off
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
