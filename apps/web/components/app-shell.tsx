"use client";

import {
  Bell,
  BookHeart,
  Compass,
  Home,
  Map,
  Plane,
  Search,
  Sparkles,
  User,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const nav = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/plan", label: "Plan", icon: Sparkles },
  { to: "/trip", label: "Today", icon: Map },
  { to: "/memories", label: "Memories", icon: BookHeart },
  { to: "/discover", label: "Discover", icon: Compass },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen paper-grain">
      {/* Desktop top nav */}
      <header className="sticky top-0 z-40 hidden md:block">
        <div className="glass border-b border-border/40">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-6">
            <Link href="/home" className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-ocean text-primary-foreground shadow-soft">
                <Plane className="h-4 w-4 -rotate-45" />
              </span>
              <span className="font-display text-lg font-bold tracking-tight">
                Voyager<span className="text-primary">.</span>
              </span>
            </Link>
            <nav className="flex items-center gap-1">
              {nav.map((n) => {
                const active =
                  pathname === n.to ||
                  (n.to !== "/home" && pathname.startsWith(n.to));
                return (
                  <Link
                    key={n.to}
                    href={n.to}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-ink-soft hover:bg-paper-deep hover:text-foreground"
                    }`}
                  >
                    {n.label}
                  </Link>
                );
              })}
            </nav>
            <div className="ml-auto flex items-center gap-2">
              <button className="grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-paper-deep">
                <Search className="h-4 w-4" />
              </button>
              <button className="relative grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-paper-deep">
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-sunset" />
              </button>
              <Link
                href="/profile"
                className="flex h-10 items-center gap-2 rounded-full bg-paper-deep pl-1 pr-3 hover:bg-paper-deep/70"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-sunset font-display text-sm font-bold text-white">
                  M
                </span>
                <span className="text-sm font-medium">Maya</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="pb-24 md:pb-12">{children}</main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-3 bottom-3 z-40 md:hidden">
        <div className="glass flex items-center justify-around rounded-full px-2 py-2 shadow-lift">
          {nav.map((n) => {
            const Icon = n.icon;
            const active =
              pathname === n.to ||
              (n.to !== "/home" && pathname.startsWith(n.to));
            return (
              <Link
                key={n.to}
                href={n.to}
                className={`flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[10px] font-medium ${
                  active ? "text-primary" : "text-ink-soft"
                }`}
              >
                <Icon className="h-5 w-5" />
                {n.label}
              </Link>
            );
          })}
          <Link
            href="/profile"
            className="flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[10px] font-medium text-ink-soft"
          >
            <User className="h-5 w-5" />
            You
          </Link>
        </div>
      </nav>
    </div>
  );
}
