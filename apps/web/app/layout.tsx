import { cn } from "@/lib/utils";
import { QueryProvider } from "@/providers/QueryProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { Toaster } from "sonner";
import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces } from "next/font/google";
import "./globals.css";

// Interface and body text: friendly, geometric, very legible at small sizes.
const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});

// Headlines: a warm "soft" serif with optical sizing, for the travel-journal
// voice. Only the axes we use are loaded.
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  axes: ["opsz", "SOFT"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Voyager — your AI travel companion",
    template: "%s · Voyager",
  },
  description:
    "Plan beautifully, travel calmly, remember forever. Voyager is the AI companion that turns every trip into a story.",
};

export const viewport: Viewport = {
  themeColor: "#faf7f1",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(figtree.variable, fraunces.variable)}
    >
      <body>
        <ThemeProvider>
          <QueryProvider>{children}</QueryProvider>
          <Toaster
            position="bottom-center"
            offset={96}
            toastOptions={{
              className:
                "!rounded-2xl !border-line !bg-card !text-foreground !shadow-lift !font-sans",
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
