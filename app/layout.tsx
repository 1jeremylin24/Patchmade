import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Familjen_Grotesk } from "next/font/google";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Patchmade: email your club without the mistakes", template: "%s · Patchmade" },
  description: SITE_DESCRIPTION,
  openGraph: { siteName: "Patchmade", type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#c2410c", viewportFit: "cover" };

// Downloaded while building and served from our own site, so visitors never contact Google.
// Atkinson was designed by the Braille Institute to keep similar letters apart, which suits proofreading.
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], variable: "--font-atkinson" });
const familjen = Familjen_Grotesk({ subsets: ["latin", "latin-ext"], weight: "700", variable: "--font-familjen" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${atkinson.variable} ${familjen.variable}`}>
      <body className="min-h-dvh font-sans antialiased">
        {/* First Tab stop: lets keyboard users jump past navigation. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-white focus:px-4 focus:py-3 focus:font-bold focus:text-ink"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
