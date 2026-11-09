"use client";

import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import {
  BookHeart,
  Compass,
  Dna,
  Home,
  LogOut,
  MessageCircle,
  Map,
  Sparkles,
  User,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { useEffect, type ReactNode } from "react";

import { AiUsageNote } from "@/components/ai-usage-note";
import { Logo } from "@/components/brand/Logo";
import {
  NotificationAlerts,
  NotificationBell,
} from "@/components/notification-bell";
import { loginPath } from "@/lib/next-path";
import { cn } from "@/lib/utils";
import { useLogout, useProfile } from "@/queries/auth";
import { useProfile as useTravelerProfile } from "@/queries/profile";

const HOME = { to: "/home", label: "Home", icon: Home };
const PLAN = { to: "/plan", label: "Plan", icon: Sparkles };
const TODAY = { to: "/today", label: "Today", icon: Map };
const MEMORIES = { to: "/memories", label: "Memories", icon: BookHeart };
const DISCOVER = { to: "/discover", label: "Discover", icon: Compass };
const COMPANION = { to: "/companion", label: "Companion", icon: MessageCircle };

/** Everything, in the top bar from tablet width up. */
const desktopNav = [HOME, PLAN, TODAY, MEMORIES, DISCOVER, COMPANION];

/** Five thumb-reach items on phones; the rest live in the account menu. */
const mobileNav = [HOME, PLAN, { ...COMPANION, label: "Ask" }, TODAY, MEMORIES];

const MENU_ITEM =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground outline-none data-[highlighted]:bg-paper-deep";

function isActive(pathname: string, to: string) {
  return pathname === to || (to !== "/home" && pathname.startsWith(to));
}

function AccountMenu({
  email,
  name,
  onSignOut,
}: {
  email?: string;
  name?: string | null;
  onSignOut: () => void;
}) {
  const initial = (name?.trim() || email)?.[0]?.toUpperCase() ?? "V";

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          aria-label="Account menu"
          className="grid size-10 place-items-center rounded-full bg-ocean-700 font-display text-base font-semibold text-white outline-none transition-colors hover:bg-ocean-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {initial}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-60 rounded-2xl border border-line bg-popover p-1.5 shadow-lift"
        >
          {email && (
            <>
              <div className="px-3 py-2">
                <p className="caption">Signed in as</p>
                <p className="truncate text-sm font-semibold">{email}</p>
                <AiUsageNote className="mt-1" />
              </div>
              <DropdownMenu.Separator className="my-1 h-px bg-line" />
            </>
          )}

          <DropdownMenu.Item asChild>
            <Link href="/discover" className={cn(MENU_ITEM, "md:hidden")}>
              <Compass className="size-4 text-ink-soft" aria-hidden />
              Discover
            </Link>
          </DropdownMenu.Item>

          <DropdownMenu.Item asChild>
            <Link href="/travel-dna" className={MENU_ITEM}>
              <Dna className="size-4 text-ink-soft" aria-hidden />
              Travel DNA
            </Link>
          </DropdownMenu.Item>

          <DropdownMenu.Item asChild>
            <Link href="/profile" className={MENU_ITEM}>
              <User className="size-4 text-ink-soft" aria-hidden />
              Profile
            </Link>
          </DropdownMenu.Item>

          <DropdownMenu.Item onSelect={onSignOut} className={MENU_ITEM}>
            <LogOut className="size-4 text-ink-soft" aria-hidden />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const profile = useProfile();
  // The traveler's own profile (name); `profile` above is the auth session.
  const traveler = useTravelerProfile();
  const logout = useLogout();

  // A 401 means there is no (refreshable) session: go sign in. Other errors,
  // like the API being down, must not bounce people out of the app.
  const unauthenticated =
    isAxiosError(profile.error) && profile.error.response?.status === 401;

  useEffect(() => {
    if (unauthenticated) router.replace(loginPath());
  }, [unauthenticated, router]);

  useEffect(() => {
    const onExpired = () => router.replace(loginPath());

    window.addEventListener("voyager:session-expired", onExpired);

    return () =>
      window.removeEventListener("voyager:session-expired", onExpired);
  }, [router]);

  const signOut = () =>
    logout.mutate(undefined, {
      onSettled: () => {
        queryClient.clear();
        router.replace("/login");
      },
    });

  return (
    <div className="paper-grain min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-card px-4 py-2 font-semibold text-ocean-700 shadow-lift focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      {/* Phone top bar: brand and account (the bottom bar has the navigation). */}
      <header className="sticky top-0 z-40 md:hidden">
        <div className="glass flex h-14 items-center justify-between border-b border-line px-4">
          <Logo href="/home" />
          <div className="flex items-center gap-1">
            {profile.data && <NotificationBell />}
            <AccountMenu
              email={profile.data?.email}
              name={traveler.data?.preferredName}
              onSignOut={signOut}
            />
          </div>
        </div>
      </header>

      {/* Top nav from tablet width up */}
      <header className="sticky top-0 z-40 hidden md:block">
        <div className="glass border-b border-line">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-6 lg:px-10">
            <Logo href="/home" />

            <nav aria-label="Main" className="flex items-center gap-1">
              {desktopNav.map((n) => {
                const active = isActive(pathname, n.to);

                return (
                  <Link
                    key={n.to}
                    href={n.to}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors",
                      active
                        ? "bg-ocean-50 text-ocean-800"
                        : "text-ink-soft hover:bg-paper-deep hover:text-foreground",
                    )}
                  >
                    {n.label}
                  </Link>
                );
              })}
            </nav>

            <div className="ml-auto flex items-center gap-2">
              {profile.data && <NotificationBell />}
              <AccountMenu
                email={profile.data?.email}
                name={traveler.data?.preferredName}
                onSignOut={signOut}
              />
            </div>
          </div>
        </div>
      </header>

      {profile.data && <NotificationAlerts />}

      <main id="main" className="pb-28 md:pb-12">
        {children}
      </main>

      {/* Phone bottom nav */}
      <nav
        aria-label="Main"
        className="fixed inset-x-3 bottom-3 z-40 md:hidden"
      >
        <div className="glass flex items-center justify-around rounded-2xl border border-line px-1.5 py-1.5 shadow-lift">
          {mobileNav.map((n) => {
            const Icon = n.icon;
            const active = isActive(pathname, n.to);

            return (
              <Link
                key={n.to}
                href={n.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-w-14 flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[0.6875rem] font-semibold transition-colors",
                  active ? "bg-ocean-50 text-ocean-800" : "text-ink-soft",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {n.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
