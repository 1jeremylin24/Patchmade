import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Patchmade", template: "%s · Patchmade" },
  description: "Send email campaigns to your contact lists from a CSV.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh font-sans antialiased">
        {/* First Tab stop: lets keyboard users jump past navigation. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-surface focus:px-3 focus:py-2 focus:text-sm"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
