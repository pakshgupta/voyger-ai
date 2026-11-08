import { ChevronDown, ExternalLink } from "lucide-react";

import type { Guide, HelpLink } from "../types";

export function OfficialLinks({ links }: { links: HelpLink[] }) {
  return (
    <ul className="space-y-1.5">
      {links.map((link) => (
        <li key={link.url}>
          <a
            href={link.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-start gap-1.5 text-sm font-medium text-ocean-700 hover:underline"
          >
            <ExternalLink className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** "If something happens": short, numbered steps, one situation at a time. */
export function Guides({ guides }: { guides: Guide[] }) {
  return (
    <section aria-labelledby="guides-heading" className="space-y-3">
      <h2 id="guides-heading" className="text-base font-semibold">
        If something happens
      </h2>
      <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
        {guides.map((guide) => (
          <details key={guide.id} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold hover:bg-paper [&::-webkit-details-marker]:hidden">
              {guide.title}
              <ChevronDown
                className="size-4 shrink-0 text-ink-soft transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <div className="space-y-3 px-4 pb-4">
              <ol className="list-decimal space-y-1.5 pl-5 text-sm text-ink-soft marker:text-ink-mute">
                {guide.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              {guide.links && <OfficialLinks links={guide.links} />}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
