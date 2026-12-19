import type { Metadata } from "next";
import { Bricolage_Grotesque, IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import { PortfolioAnalytics } from "@/components/analytics/PortfolioAnalytics";
import { getSiteUrl, GOOGLE_SITE_VERIFICATION } from "@/lib/seo/metadata";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-bricolage",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  applicationName: "BEYOND THE CODE",
  title: "BEYOND THE CODE — Arif Erdem Taşgın",
  description:
    "Interactive AI-powered portfolio of Arif Erdem Taşgın (Arif Erdem Tasgin), Computer Engineering student at Marmara University.",
  authors: [{ name: "Arif Erdem Taşgın" }],
  creator: "Arif Erdem Taşgın",
  publisher: "Arif Erdem Taşgın",
  keywords: [
    "Arif Erdem Taşgın",
    "Arif Erdem Tasgin",
    "BEYOND THE CODE",
    "Marmara University",
    "Computer Engineering",
    "Software Engineering Portfolio",
    "Ask Arif AI",
  ],
  verification: {
    google: GOOGLE_SITE_VERIFICATION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${ibmPlexSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-obsidian text-paper antialiased selection:bg-periwinkle selection:text-obsidian">
        {children}
        <PortfolioAnalytics enabled={process.env.VERCEL === "1"} />
      </body>
    </html>
  );
}
