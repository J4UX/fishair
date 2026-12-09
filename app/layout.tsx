import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL
      ? process.env.NEXT_PUBLIC_SITE_URL.startsWith("http")
        ? process.env.NEXT_PUBLIC_SITE_URL
        : `https://${process.env.NEXT_PUBLIC_SITE_URL}`
      : process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "https://fishair.pl"
  ),
  title: {
    default: "FISH.AIR - Znajdź najlepsze miejsca do wędkowania w Polsce",
    template: "%s | FISH.AIR",
  },
  description:
    "FISH.AIR wykorzystuje zaawansowaną analizę danych pogodowych i środowiskowych, aby pomóc wędkarzom w Polsce znaleźć najlepsze miejsca do połowu.",
  applicationName: "FISH.AIR",
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png", sizes: "192x192" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "pl_PL",
    alternateLocale: ["en_US"],
    siteName: "FISH.AIR",
    title: "FISH.AIR - Mapa łowisk w Polsce",
    description:
      "Interaktywna mapa jezior, rzek i zalewów w Polsce z prognozami brań i warunkami wędkarskimi.",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Mapa łowisk FISH.AIR z polskimi jeziorami i rzekami",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "FISH.AIR - Mapa łowisk w Polsce",
    description:
      "Interaktywna mapa jezior, rzek i zalewów w Polsce z prognozami brań i warunkami wędkarskimi.",
    images: ["/og-image.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#15566a",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
