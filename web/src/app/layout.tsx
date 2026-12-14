import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Sinhala } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { siteUrl } from "@/lib/site-url";
import { THEME_BOOT_SCRIPT } from "@/lib/theme-boot";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Lyrics are Sinhala; a font drawn for it reads far better than a system fallback. */
const notoSinhala = Noto_Sans_Sinhala({
  variable: "--font-noto-sinhala",
  subsets: ["sinhala"],
  weight: ["400", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Chordslanka — Sinhala song chords and lyrics",
    template: "%s · Chordslanka",
  },
  description:
    "Sinhala song chords and lyrics. Transpose to your key, see guitar and keyboard shapes, and auto-scroll while you play.",
  openGraph: { siteName: "Chordslanka", type: "website" },
  appleWebApp: { capable: true, title: "Chordslanka", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#0e0c12" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${notoSinhala.variable} h-full antialiased`}
      // The theme script adds a class before React wakes up.
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
