import type { Metadata } from "next";
import { LinksPageDesktop, LinksPageMobile } from "@/component/Links";
import { getIsMobile } from "@/lib/isMobile";
import { generatePageMetadata } from "@/lib/metadata";

export const metadata: Metadata = generatePageMetadata({
  title: "All My Links",
  description:
    "Every link in one place: Holdfast and my other projects, Instagram, X, LinkedIn and YouTube, and my code on GitHub, GitLab and LeetCode.",
  path: "/links",
  keywords: [
    "social links",
    "contact links",
    "social media",
    "GitHub profile",
    "LinkedIn profile",
    "LeetCode profile",
    "coding profiles",
    "developer links",
  ],
});

export default async function LinksPage() {
  const isMobile = await getIsMobile();

  return isMobile ? <LinksPageMobile /> : <LinksPageDesktop />;
}
