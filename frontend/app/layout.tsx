import type { Metadata } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/providers";
import { ErrorBoundary } from "@/components/error-boundary";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ThemeScript } from "@/components/theme/ThemeScript";
import { siteConfig } from "@/lib/config/site";
import "./globals.css";

// Self-hosted (app/fonts, SIL OFL): fetching them from Google at build time failed now and then and broke builds.
const sofiaSans = localFont({
  src: "./fonts/sofia-sans-latin.woff2",
  weight: "400 700",
  variable: "--font-sofia-sans",
});

const anton = localFont({
  src: "./fonts/anton-latin.woff2",
  weight: "400",
  display: "swap",
  variable: "--font-display",
});

const caveat = localFont({
  src: "./fonts/caveat-latin.woff2",
  weight: "500 700",
  display: "swap",
  variable: "--font-hand",
});

const SITE_TITLE = `${siteConfig.name}: posts only you could have written`;
const SITE_DESCRIPTION =
  "Turn this week's real work into a post. We mark the generic phrases, ask what really happened, and rewrite it for LinkedIn, X and Threads with only your facts. Every line shows where it came from. Free to try, no signup.";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: SITE_TITLE,
    template: `%s | ${siteConfig.name}`,
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: siteConfig.url,
    siteName: siteConfig.name,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${sofiaSans.className} ${anton.variable} ${caveat.variable}`}>
        {/* In the body, not <head>: Netlify adds a line break inside <head>, and React can't hydrate an element after it. */}
        <ThemeScript />
        <ThemeProvider>
          <Providers>
            <ErrorBoundary>{children}</ErrorBoundary>
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}