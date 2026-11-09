"use client";

import { format, parseISO } from "date-fns";
import { Copy, Link2, MessageCircle, Phone, Plus, Trash2, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { requestErrorMessage } from "@/lib/errors";
import { useUpdateProfile } from "@/queries/profile";
import { safetyKeys, useShareTrip, useUnshareTrip } from "@/queries/safety";

import type { EmergencyContact, TripSafety } from "../types";

const MAX_CONTACTS = 5;

/** wa.me wants digits with the country code; a bare 10-digit number is Indian. */
function whatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

const shareText = (destination: string, url: string) =>
  `I'm travelling to ${destination}. Here is my plan, where I'm staying and the emergency numbers there: ${url}`;

/**
 * Keep family in the loop: a private link to the trip (shown once, can be
 * turned off), and the people to send it to, one tap on WhatsApp.
 */
export function FamilyShare({
  tripId,
  safety,
}: {
  tripId: string;
  safety: TripSafety;
}) {
  const share = useShareTrip(tripId);
  const unshare = useUnshareTrip(tripId);
  const update = useUpdateProfile();
  const queryClient = useQueryClient();
  // The token is only ever returned once, when the link is made.
  const [url, setUrl] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: "", phone: "", relation: "" });

  const contacts = safety.contacts;
  const destination = safety.destination || "my trip";

  const makeLink = () =>
    share.mutate(undefined, {
      onSuccess: ({ token }) =>
        setUrl(`${window.location.origin}/shared?t=${encodeURIComponent(token)}`),
      onError: (error) => toast.error(requestErrorMessage(error)),
    });

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy; select the link and copy it instead.");
    }
  };

  const saveContacts = (next: EmergencyContact[]) =>
    update.mutate(
      {
        emergencyContacts: next.map((c) => ({
          name: c.name,
          phone: c.phone,
          relation: c.relation || null,
        })),
      },
      {
        onSuccess: () =>
          queryClient.invalidateQueries({ queryKey: safetyKeys.trip(tripId) }),
        onError: (error) => toast.error(requestErrorMessage(error)),
      },
    );

  const addContact = () => {
    const name = draft.name.trim();
    const phone = draft.phone.trim();
    if (!name || !phone) return;
    saveContacts([...contacts, { name, phone, relation: draft.relation.trim() || null }]);
    setDraft({ name: "", phone: "", relation: "" });
    setAdding(false);
  };

  const whatsApp = (phone?: string) => {
    if (!url) return undefined;
    const text = encodeURIComponent(shareText(destination, url));
    return phone
      ? `https://wa.me/${whatsAppNumber(phone)}?text=${text}`
      : `https://wa.me/?text=${text}`;
  };

  return (
    <section aria-labelledby="family-heading" className="space-y-4">
      <div>
        <h2 id="family-heading" className="text-base font-semibold">
          Keep your family in the loop
        </h2>
        <p className="text-sm text-ink-soft">
          A private link shows them where you stay, how you travel, your day
          plan and the emergency numbers. No prices, nothing else from your
          account.
        </p>
      </div>

      {safety.canShare === false ? (
        <p className="rounded-xl border border-line bg-card p-4 text-sm text-ink-soft">
          The family link is made by whoever planned the trip. You can still
          add your own emergency contacts below and call them from here.
        </p>
      ) : (
        <div className="space-y-3 rounded-xl border border-line bg-card p-4">
          {url ? (
            <>
              <div className="flex items-center gap-2 rounded-lg bg-paper px-3 py-2">
                <Link2 className="size-4 shrink-0 text-ocean-700" aria-hidden />
                <input
                  readOnly
                  value={url}
                  aria-label="Family link"
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={copy}>
                  <Copy /> Copy link
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <a href={whatsApp()} target="_blank" rel="noreferrer">
                    <MessageCircle /> Share on WhatsApp
                  </a>
                </Button>
              </div>
              <p className="caption">
                Save or send it now: for your safety Voyager keeps only a
                fingerprint of the link and can&apos;t show it again.
              </p>
            </>
          ) : safety.share.active ? (
            <p className="text-sm text-ink-soft">
              A family link is on until{" "}
              {format(parseISO(safety.share.expiresAt!), "d MMM yyyy")}. To send
              it again, make a new link; the old one will stop working.
            </p>
          ) : (
            <p className="text-sm text-ink-soft">No family link yet.</p>
          )}

          <div className="flex flex-wrap gap-2">
            {!url && (
              <Button size="sm" onClick={makeLink} loading={share.isPending}>
                <Link2 /> {safety.share.active ? "Make a new link" : "Make a family link"}
              </Button>
            )}
            {(safety.share.active || url) && (
              <Button
                size="sm"
                variant="ghost"
                loading={unshare.isPending}
                onClick={() =>
                  unshare.mutate(undefined, {
                    onSuccess: () => {
                      setUrl(null);
                      toast("The family link is off");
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

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Emergency contacts</h3>
        {contacts.length === 0 && !adding && (
          <p className="text-sm text-ink-soft">
            Add the people to tell if something happens. They&apos;re saved to
            your profile for every trip.
          </p>
        )}

        {contacts.length > 0 && (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
            {contacts.map((c, i) => (
              <li key={`${c.phone}-${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5">
                <span className="min-w-0 flex-1 text-sm">
                  <span className="font-semibold">{c.name}</span>
                  {c.relation && <span className="text-ink-soft"> · {c.relation}</span>}
                  <span className="block text-xs text-ink-soft tabular-nums">{c.phone}</span>
                </span>
                <span className="flex flex-wrap gap-1.5">
                  <Button size="xs" variant="outline" asChild>
                    <a href={`tel:${c.phone.replace(/\s/g, "")}`}>
                      <Phone /> Call
                    </a>
                  </Button>
                  {url && (
                    <Button size="xs" variant="outline" asChild>
                      <a href={whatsApp(c.phone)} target="_blank" rel="noreferrer">
                        <MessageCircle /> Send the link
                      </a>
                    </Button>
                  )}
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Remove ${c.name}`}
                    disabled={update.isPending}
                    onClick={() => saveContacts(contacts.filter((_, j) => j !== i))}
                  >
                    <Trash2 />
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}

        {adding ? (
          <div className="grid gap-3 rounded-xl border border-line bg-card p-4 sm:grid-cols-3">
            <Field label="Name">
              {(control) => (
                <Input
                  {...control}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. Maa"
                />
              )}
            </Field>
            <Field label="Phone, with country code">
              {(control) => (
                <Input
                  {...control}
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  inputMode="tel"
                  placeholder="+91 98765 43210"
                />
              )}
            </Field>
            <Field label="Relation (optional)">
              {(control) => (
                <Input
                  {...control}
                  value={draft.relation}
                  onChange={(e) => setDraft({ ...draft, relation: e.target.value })}
                  placeholder="e.g. Mother"
                />
              )}
            </Field>
            <div className="flex gap-2 sm:col-span-3">
              <Button size="sm" onClick={addContact} loading={update.isPending}>
                Save contact
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          contacts.length < MAX_CONTACTS && (
            <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
              <Plus /> Add a contact
            </Button>
          )
        )}
      </div>
    </section>
  );
}
