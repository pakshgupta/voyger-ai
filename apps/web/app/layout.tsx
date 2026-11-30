import { ServerWakeNotice } from "@/components/server-wake-notice";
import { cn } from "@/lib/utils";
import { QueryProvider } from "@/providers/QueryProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { Toaster } from "sonner";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

// One family for the whole product: friendly but precise, very legible at
// small sizes, and strong enough at heavier weights to carry the headings.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Voyager · Trip plans you can actually afford",
    template: "%s · Voyager",
  },
  description:
    "Voyager drafts day-by-day trip plans from real hotels, restaurants and weather, checks them against your budget, and waits for your approval.",
};

export const viewport: Viewport = {
  themeColor: "#f7f7f5",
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
      className={cn(jakarta.variable)}
    >
      <body>
        <ThemeProvider>
          <QueryProvider>{children}</QueryProvider>
          <ServerWakeNotice />
          <Toaster
            position="bottom-center"
            offset={96}
            toastOptions={{
              className:
                "!rounded-xl !border-line !bg-card !text-foreground !shadow-lift !font-sans",
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
