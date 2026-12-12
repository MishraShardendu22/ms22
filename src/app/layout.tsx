import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import {
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Instrument_Serif,
} from "next/font/google";
import { SidebarWrapper } from "@/component/Sidebar/SidebarWrapper";
import { CDN_ICON_PNG, CDN_PROFESSIONAL_AVIF } from "@/static/cdn";
import { BaseURL } from "@/static/data";
import { getRootJsonLd, SEO_KEYWORDS } from "@/static/site";

const instrumentSerif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  preload: true,
  adjustFontFallback: true,
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  fallback: ["ui-monospace", "monospace"],
  preload: true,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0d11" },
    { media: "(prefers-color-scheme: light)", color: "#0a0d11" },
  ],
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: new URL(BaseURL),
  title: {
    template: "%s | Shardendu Sankritya Mishra",
    default: "Shardendu Sankritya Mishra | Software Developer and Engineer",
  },
  description:
    "Software Developer specializing in Go, React, Next.js & TypeScript. Building scalable web applications with Docker, Kubernetes & cloud-native tech.",
  applicationName: "Shardendu Sankritya Mishra Portfolio",
  keywords: SEO_KEYWORDS,
  authors: [{ name: "Shardendu Sankritya Mishra", url: BaseURL }],
  creator: "Shardendu Sankritya Mishra",
  publisher: "Shardendu Sankritya Mishra",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: CDN_ICON_PNG, sizes: "192x192", type: "image/png" },
      { url: CDN_ICON_PNG, sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: CDN_ICON_PNG, sizes: "192x192", type: "image/png" },
      { url: CDN_ICON_PNG, sizes: "512x512", type: "image/png" },
    ],
    other: [
      {
        rel: "icon",
        type: "image/x-icon",
        sizes: "48x48",
        url: "/favicon.ico",
      },
      {
        rel: "apple-touch-icon",
        sizes: "180x180",
        url: CDN_ICON_PNG,
      },
    ],
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: BaseURL,
    title: "Shardendu Sankritya Mishra - Software Developer and Engineer",
    description:
      "Software Developer specializing in Go, React, Next.js & TypeScript. Building scalable web applications with Docker, Kubernetes & cloud-native tech.",
    siteName: "Shardendu Sankritya Mishra Portfolio",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Shardendu Sankritya Mishra - Software Developer Portfolio",
        type: "image/png",
      },
      {
        url: CDN_PROFESSIONAL_AVIF,
        width: 512,
        height: 512,
        alt: "Shardendu Sankritya Mishra Professional Photo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Shardendu Sankritya Mishra - Software Developer and Engineer",
    description:
      "Software Developer specializing in Go, React, Next.js & TypeScript. Building scalable web applications with Docker, Kubernetes & cloud-native tech.",
    site: "@Shardendu_M",
    creator: "@Shardendu_M",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Shardendu Sankritya Mishra - Software Developer Portfolio",
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "chI5V43cE0xK-V-aK_-sWYlvBiD5nVXde5dVhg_dDoY",
  },
  category: "technology",
  classification: "Portfolio Website",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Shardendu Portfolio",
    startupImage: CDN_ICON_PNG,
  },
  formatDetection: {
    telephone: false,
  },
  alternates: {
    canonical: BaseURL,
    languages: {
      "en-US": BaseURL,
    },
    types: {
      "application/rss+xml": [{ url: "/feed.xml", title: "RSS Feed" }],
    },
  },
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "default",
    "apple-mobile-web-app-title": "Shardendu Portfolio",
    "application-name": "Shardendu Portfolio",
    "msapplication-TileColor": "#000000",
    "msapplication-config": "/browserconfig.xml",
    author: "Shardendu Sankritya Mishra",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = getRootJsonLd(BaseURL);

  return (
    <html lang="en" dir="ltr" className="scroll-smooth">
      <head>
        <link
          rel="preconnect"
          href="https://res.cloudinary.com"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link
          rel="alternate"
          type="application/rss+xml"
          title="RSS Feed for Shardendu Sankritya Mishra"
          href="/feed.xml"
        />
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data requires dangerouslySetInnerHTML - content is safe static data
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script
          src="https://analytics.ahrefs.com/analytics.js"
          data-key="j/U02GSMOQ3sXSG4XtOwPA"
          async
        />
      </head>
      <body
        className={`${instrumentSerif.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable} antialiased`}
      >
        <noscript>
          <div
            style={{
              padding: "2rem",
              textAlign: "center",
              backgroundColor: "#1a1a1a",
              color: "#fff",
            }}
          >
            <p
              style={{
                fontSize: "1.5rem",
                fontWeight: "bold",
                margin: "0 0 1rem",
              }}
            >
              Shardendu Sankritya Mishra - Software Developer
            </p>
            <p>
              Please enable JavaScript to view the full portfolio experience.
            </p>
            <p>
              Email:{" "}
              <a
                href="mailto:mishrashardendu22@gmail.com"
                style={{ color: "#06b6d4" }}
              >
                mishrashardendu22@gmail.com
              </a>
            </p>
          </div>
        </noscript>
        <Analytics />
        <SpeedInsights />
        {/* Unified Continuous Global Canvas (Grid & Ambient Glow) */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div className="absolute inset-0 bg-grid-lines" />
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#d9a55b]/5 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#e6b56c]/3 rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 flex min-h-screen w-full max-w-full overflow-x-clip">
          <SidebarWrapper />
          {/* Bottom padding keeps content clear of the mobile nav bar */}
          <div className="flex-1 min-w-0 w-full max-w-full overflow-x-clip pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
