import type { Metadata } from "next";
import { BaseURL } from "@/static/data";

function normalizeBaseUrl(url: string): string {
  return url.endsWith("/") ? url.slice(0, -1) : url;
}

export function generatePageMetadata({
  title,
  description,
  path = "",
  keywords = [],
  images = [],
  noIndex = false,
  follow = true,
}: {
  title: string;
  description: string;
  path?: string;
  keywords?: string[];
  images?: Array<{ url: string; width: number; height: number; alt: string }>;
  noIndex?: boolean;
  follow?: boolean;
}): Metadata {
  const normalizedBaseUrl = normalizeBaseUrl(BaseURL);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url =
    normalizedPath === "/"
      ? normalizedBaseUrl
      : `${normalizedBaseUrl}${normalizedPath}`;
  const defaultImages =
    images.length > 0
      ? images
      : [
          {
            url: `${normalizedBaseUrl}/opengraph-image`,
            width: 1200,
            height: 630,
            alt: `${title} - Shardendu Sankritya Mishra`,
          },
        ];
  const shouldFollow = noIndex ? follow : true;

  return {
    title,
    description,
    keywords: [
      ...keywords,
      "Shardendu Sankritya Mishra",
      "Software Developer",
      "Portfolio",
    ],
    authors: [{ name: "Shardendu Sankritya Mishra", url: normalizedBaseUrl }],
    creator: "Shardendu Sankritya Mishra",
    publisher: "Shardendu Sankritya Mishra",
    openGraph: {
      title,
      description,
      url,
      siteName: "Shardendu Sankritya Mishra Portfolio",
      images: defaultImages,
      type: "website",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: "@Shardendu_M",
      site: "@Shardendu_M",
      images: defaultImages.map((img) => img.url),
    },
    alternates: {
      canonical: url,
      languages: {
        "en-US": url,
      },
    },
    robots: {
      index: !noIndex,
      follow: shouldFollow,
      nocache: false,
      googleBot: {
        index: !noIndex,
        follow: shouldFollow,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    other: {
      "og:url": url,
      "og:type": "website",
      "article:author": "Shardendu Sankritya Mishra",
      "twitter:domain": normalizedBaseUrl.replace(/^https?:\/\//, ""),
      "twitter:url": url,
    },
  };
}
