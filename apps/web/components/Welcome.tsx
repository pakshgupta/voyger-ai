import heroPhoto from "@/assets/dest-kyoto.jpg";
import memoryFriends from "@/assets/memory-friends.jpg";
import memoryLisbon from "@/assets/memory-lisbon.jpg";
import memoryParis from "@/assets/memory-paris.jpg";
import {
  ArrowRight,
  BedDouble,
  CalendarClock,
  Check,
  CloudSun,
  Coins,
  Hand,
  Lock,
  MapPin,
  Pin,
  ShieldCheck,
  Train,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------------ *
 * The public landing page. It speaks to how planning a trip feels: exciting,
 * but anxious about money and about getting it wrong. So it leads with
 * relief (a plan you can afford, that you approve), shows the real product
 * instead of slogans, and is explicit about what Voyager will never do.
 * No invented testimonials, user counts or partner logos.
 * ------------------------------------------------------------------------ */

const NAV = [
  { href: "#how", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#promise", label: "Our promise" },
];

function Section({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn("scroll-mt-20 px-4 sm:px-6", className)}>
      <div className="mx-auto max-w-6xl">{children}</div>
    </section>
  );
}

function SectionIntro({
  label,
  title,
  body,
  center = false,
}: {
  label: string;
  title: string;
  body?: string;
  center?: boolean;
}) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      <p className="eyebrow text-ocean-700">{label}</p>
      <h2 className="heading-1 mt-2">{title}</h2>
      {body && <p className="lead mt-3">{body}</p>}
    </div>
  );
}

/* ---- Product previews: drawn with the app's own styles, not screenshots -- */

function PreviewRow({
  time,
  title,
  note,
  Icon,
  pinned,
}: {
  time: string;
  title: string;
  note: string;
  Icon: LucideIcon;
  pinned?: boolean;
}) {
  return (
    <li className="flex items-start gap-3 py-2.5">
      <span className="w-11 shrink-0 pt-0.5 text-xs font-semibold tabular-nums text-ink-mute">
        {time}
      </span>
      <span className="grid size-7 shrink-0 place-items-center rounded-md bg-paper-deep text-ink-soft">
        <Icon className="size-3.5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-sm font-semibold">
          {title}
          {pinned && <Pin className="size-3 text-ocean-600" aria-label="Pinned" />}
        </span>
        <span className="block text-xs text-ink-mute">{note}</span>
      </span>
    </li>
  );
}

function PlanPreview() {
  return (
    <div className="rounded-2xl border border-line bg-card shadow-lift">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <p className="text-sm font-bold">Kyoto, slow and green</p>
          <p className="text-xs text-ink-mute">12 – 15 Apr · 2 travelers</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-lagoon-50 px-2 py-0.5 text-xs font-semibold text-lagoon-800">
          <CloudSun className="size-3.5" aria-hidden /> 18°
        </span>
      </div>

      <div className="px-4 pt-3">
        <div className="flex gap-1.5 text-xs font-semibold">
          {["Day 1", "Day 2", "Day 3", "Day 4"].map((d, i) => (
            <span
              key={d}
              className={cn(
                "rounded-md px-2.5 py-1",
                i === 1 ? "bg-ocean-700 text-white" : "bg-paper-deep text-ink-soft",
              )}
            >
              {d}
            </span>
          ))}
        </div>
        <ul className="mt-1 divide-y divide-line">
          <PreviewRow time="08:30" title="Fushimi Inari, early" note="Before the crowds · free" Icon={MapPin} pinned />
          <PreviewRow time="12:30" title="Lunch at Vermillion" note="Local café · about ¥2,400" Icon={Coins} />
          <PreviewRow time="15:00" title="Tofuku-ji gardens" note="Moss and maples · ¥600" Icon={MapPin} />
        </ul>
      </div>

      <div className="mx-4 mb-4 mt-2 rounded-xl bg-paper p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-moss-700">Fits your budget</span>
          <span className="text-ink-mute">¥118,000 of ¥140,000</span>
        </div>
        <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-paper-deeper">
          <span className="absolute inset-y-0 left-0 w-[46%] bg-ocean-600" />
          <span className="absolute inset-y-0 left-[46%] w-[14%] bg-gold-300" />
          <span className="absolute inset-y-0 left-[60%] w-[20%] bg-sunset-400" />
        </div>
      </div>
    </div>
  );
}

function BudgetPreview() {
  return (
    <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
      <p className="text-sm font-bold">About ₹4,300 over your ₹20,000 budget</p>
      <p className="mt-1 text-xs text-ink-mute">
        ₹14,800 for the hotel · ₹3,600 getting there · ₹5,900 meals and sights
      </p>
      <div className="relative mt-4 h-2.5 overflow-hidden rounded-full bg-paper-deep">
        <span className="absolute inset-y-0 left-0 w-[58%] bg-ocean-600" />
        <span className="absolute inset-y-0 left-[58%] w-[14%] bg-gold-300" />
        <span className="absolute inset-y-0 left-[72%] w-[23%] bg-sunset-400" />
        <span className="absolute inset-y-[-2px] left-[78%] w-0.5 bg-ink" />
      </div>
      <p className="mt-5 text-xs font-semibold text-ink-soft">Make it fit</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        {[
          { Icon: BedDouble, t: "Budget stay", s: "Homestays, hostels" },
          { Icon: CalendarClock, t: "Shorten to 3 days", s: "What ₹20,000 covers" },
          { Icon: Wallet, t: "Raise to ₹25,000", s: "Keep it as it is" },
        ].map(({ Icon, t, s }) => (
          <div key={t} className="rounded-lg border border-line px-3 py-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold">
              <Icon className="size-3.5 text-ocean-600" aria-hidden /> {t}
            </p>
            <p className="text-[0.6875rem] text-ink-mute">{s}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function FlexPreview() {
  return (
    <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold">Today · Day 2</p>
        <span className="rounded-full bg-sunset-50 px-2 py-0.5 text-xs font-semibold text-sunset-700">
          Running 40 min late
        </span>
      </div>
      <ul className="mt-2 divide-y divide-line">
        <PreviewRow time="10:10" title="Old Town walk" note="Moved from 09:30" Icon={MapPin} />
        <PreviewRow time="13:00" title="Lunch, Café Ilha" note="Pinned · stays put" Icon={Coins} pinned />
        <PreviewRow time="16:00" title="Train to Sintra" note="Booked by you" Icon={Train} pinned />
      </ul>
      <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-paper px-3 py-2 text-xs text-ink-soft">
        <Check className="size-3.5 text-moss-600" aria-hidden />
        Shifted the loose plans. Your pinned times didn&apos;t move.
      </p>
    </div>
  );
}

function MemoriesPreview() {
  const photos = [
    { src: memoryLisbon, alt: "A tram on a Lisbon street", r: "-rotate-3" },
    { src: memoryParis, alt: "A Paris café terrace", r: "rotate-2" },
    { src: memoryFriends, alt: "Friends laughing at dinner", r: "-rotate-1" },
  ];

  return (
    <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
      <div className="grid grid-cols-3 gap-3">
        {photos.map((p) => (
          <div key={p.alt} className={cn("rounded-lg bg-white p-1.5 shadow-card", p.r)}>
            <Image
              src={p.src}
              alt={p.alt}
              className="aspect-[4/5] w-full rounded-md object-cover"
              sizes="(min-width: 1024px) 160px, 30vw"
            />
          </div>
        ))}
      </div>
      <p className="mt-5 text-sm font-semibold">
        “Chai at Lal Tibba while the clouds rolled through the valley.”
      </p>
      <p className="mt-1 text-xs text-ink-mute">Mussoorie · Day 2 · a moment you kept</p>
    </div>
  );
}

/* ---- Page ---------------------------------------------------------------- */

const STEPS = [
  {
    n: "1",
    title: "Tell us the basics",
    body: "Where, when, who's coming, how you'll get there and what you can spend. Two minutes, no account details to dig out.",
  },
  {
    n: "2",
    title: "Review a real draft",
    body: "A day-by-day plan built from hotels, restaurants and sights that exist, with the weather for your dates. Swap anything you don't like.",
  },
  {
    n: "3",
    title: "Approve, then travel",
    body: "Nothing is saved until you say so. On the day, Voyager keeps your plan in step when things run late.",
  },
];

const FEATURES: {
  label: string;
  title: string;
  body: string;
  points: string[];
  Preview: () => React.ReactElement;
}[] = [
  {
    label: "Budget first",
    title: "Know it fits before you fall in love with it",
    body: "Your budget covers everything: getting there, the stay, meals and tickets. If a trip won't fit, Voyager tells you before it plans, and shows you the honest ways to make it work.",
    points: [
      "Stay, travel and spending shown separately",
      "One-tap fixes: cheaper stay, fewer days, or a new budget",
      "Listed prices are labelled as listings, never as quotes",
    ],
    Preview: BudgetPreview,
  },
  {
    label: "On the trip",
    title: "Days that bend instead of break",
    body: "Plans are loose by default, so a long lunch doesn't wreck the afternoon. Pin what's fixed, and Voyager reshuffles the rest around it.",
    points: [
      "“Running late” moves loose plans, never pinned ones",
      "Long train journeys are treated as travel days",
      "Reminders the evening before and on the morning of",
    ],
    Preview: FlexPreview,
  },
  {
    label: "Afterwards",
    title: "Keep what mattered",
    body: "Photos, notes and small moments, attached to the places they happened. Replay the whole journey on a map, and Voyager learns what you love for next time.",
    points: [
      "A journal for every trip, built from your own photos",
      "Memories you can edit or delete at any time",
      "Your Travel DNA shapes future suggestions",
    ],
    Preview: MemoriesPreview,
  },
];

const PROMISES: { Icon: LucideIcon; title: string; body: string }[] = [
  {
    Icon: Hand,
    title: "You approve everything",
    body: "Voyager drafts. You decide. No plan becomes a trip without your say-so.",
  },
  {
    Icon: Lock,
    title: "It never books or charges",
    body: "No card on file and no hidden bookings. You book where you choose.",
  },
  {
    Icon: ShieldCheck,
    title: "Honest about prices",
    body: "Hotel prices are listing prices, converted at the day's rate, and labelled that way.",
  },
  {
    Icon: MapPin,
    title: "Real places only",
    body: "Plans are built from live listings and maps, not names made up to fill a day.",
  },
];

export default function Welcome() {
  return (
    <div className="min-h-dvh bg-paper text-foreground">
      {/* ---- Nav ---- */}
      <header className="glass sticky top-0 z-40 border-b border-line">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4 sm:px-6">
          <Logo href="/" />
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="rounded-md px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:text-foreground"
              >
                {n.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/signup">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* ---- Hero ---- */}
        <Section className="pb-16 pt-12 sm:pt-16 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs font-semibold text-ink-soft shadow-soft">
                <span className="size-1.5 rounded-full bg-moss-600" aria-hidden />
                Trip planning that respects your budget
              </p>
              <h1 className="heading-hero mt-5 max-w-xl">
                Plan the trip you can{" "}
                <span className="text-ocean-700">actually take.</span>
              </h1>
              <p className="lead mt-5 max-w-lg">
                Voyager drafts a day-by-day plan from real hotels, restaurants
                and weather, checks it against what you want to spend, and waits
                for your approval before anything is saved.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link href="/signup">
                    Plan your first trip <ArrowRight />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/login">Sign in</Link>
                </Button>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
                {["Free to use", "No card needed", "Never books for you"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check className="size-4 text-moss-600" aria-hidden /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="relative overflow-hidden rounded-3xl">
                <Image
                  src={heroPhoto}
                  alt="A quiet temple path in Kyoto"
                  priority
                  className="aspect-[4/5] w-full object-cover sm:aspect-[5/5] lg:aspect-[4/5]"
                  sizes="(min-width: 1024px) 480px, 90vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/30 via-transparent to-transparent" />
              </div>
              <div className="relative -mt-40 px-4 sm:-mt-48 sm:px-8 lg:absolute lg:-left-16 lg:bottom-8 lg:mt-0 lg:w-[22rem] lg:px-0">
                <PlanPreview />
              </div>
            </div>
          </div>
        </Section>

        {/* ---- Real data strip ---- */}
        <div className="border-y border-line bg-card px-4 py-5 sm:px-6">
          <ul className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm font-medium text-ink-soft">
            {[
              { Icon: BedDouble, t: "Live hotel and restaurant listings" },
              { Icon: CloudSun, t: "Forecasts for your exact dates" },
              { Icon: Coins, t: "Daily exchange rates" },
              { Icon: MapPin, t: "Maps of every day" },
            ].map(({ Icon, t }) => (
              <li key={t} className="flex items-center gap-2">
                <Icon className="size-4 text-ocean-600" aria-hidden /> {t}
              </li>
            ))}
          </ul>
        </div>

        {/* ---- How it works ---- */}
        <Section id="how" className="py-20 lg:py-24">
          <SectionIntro
            center
            label="How it works"
            title="From “where should we go?” to a plan you trust"
            body="Three steps, and you're in charge of every one."
          />
          <ol className="mt-12 grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-2xl border border-line bg-card p-6 shadow-card">
                <span className="grid size-8 place-items-center rounded-lg bg-ocean-50 text-sm font-bold text-ocean-700">
                  {s.n}
                </span>
                <h3 className="heading-3 mt-4">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.body}</p>
              </li>
            ))}
          </ol>
        </Section>

        {/* ---- Features ---- */}
        <div id="features" className="scroll-mt-20 space-y-20 pb-20 lg:space-y-28 lg:pb-28">
          {FEATURES.map(({ label, title, body, points, Preview }, i) => (
            <Section key={title}>
              <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
                <div className={cn(i % 2 === 1 && "lg:order-2")}>
                  <SectionIntro label={label} title={title} body={body} />
                  <ul className="mt-6 space-y-2.5">
                    {points.map((p) => (
                      <li key={p} className="flex items-start gap-2.5 text-sm text-foreground">
                        <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ocean-50">
                          <Check className="size-3 text-ocean-700" aria-hidden />
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-3xl bg-paper-deep p-4 sm:p-8">
                  <Preview />
                </div>
              </div>
            </Section>
          ))}
        </div>

        {/* ---- Promise ---- */}
        <Section id="promise" className="border-t border-line bg-card py-20 lg:py-24">
          <SectionIntro
            center
            label="Our promise"
            title="An assistant you don't have to second-guess"
            body="Trip planning involves your money and your time off. Here's what Voyager will and won't do with them."
          />
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROMISES.map(({ Icon, title, body }) => (
              <li key={title} className="rounded-2xl border border-line p-6">
                <Icon className="size-5 text-ocean-700" aria-hidden />
                <h3 className="heading-3 mt-4">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{body}</p>
              </li>
            ))}
          </ul>
        </Section>

        {/* ---- Closing call to action ---- */}
        <Section className="py-20 lg:py-24">
          <div className="relative overflow-hidden rounded-3xl bg-ocean-900 px-6 py-14 text-center text-white sm:px-12">
            <div
              aria-hidden
              className="absolute inset-0 opacity-40 [background:radial-gradient(60%_80%_at_50%_0%,var(--color-ocean-600),transparent)]"
            />
            <div className="relative">
              <h2 className="heading-1 text-white">Where to next?</h2>
              <p className="mx-auto mt-3 max-w-md text-[0.9375rem] leading-relaxed text-white/80">
                Tell Voyager the basics and see a real, costed plan in a couple
                of minutes. You can change everything.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg" className="bg-white text-ocean-900 hover:bg-ocean-50">
                  <Link href="/signup">
                    Start planning <ArrowRight />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="ghost"
                  className="text-white hover:bg-white/10 hover:text-white"
                >
                  <Link href="/login">I have an account</Link>
                </Button>
              </div>
            </div>
          </div>
        </Section>
      </main>

      <footer className="border-t border-line px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <Logo href="/" />
          <p className="text-sm text-ink-mute">
            © {new Date().getFullYear()} Voyager. Plans are suggestions; check
            prices and opening times before you book.
          </p>
        </div>
      </footer>
    </div>
  );
}
