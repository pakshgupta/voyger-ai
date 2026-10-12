"use client";

import * as React from "react";

import { ThemeProvider as NextThemeProvider } from "next-themes";

interface Props {
  children: React.ReactNode;
}

/**
 * The design system is light-only for now. The theme is pinned so a visitor's
 * OS dark mode can never switch on `dark:` utilities that have no tokens.
 * To add dark mode later: define `.dark` tokens in globals.css, then replace
 * `forcedTheme` with `defaultTheme="system"` and `enableSystem`.
 */
export function ThemeProvider({ children }: Props) {
  return (
    <NextThemeProvider
      attribute="class"
      forcedTheme="light"
      enableSystem={false}
      disableTransitionOnChange
    >
      {children}
    </NextThemeProvider>
  );
}
