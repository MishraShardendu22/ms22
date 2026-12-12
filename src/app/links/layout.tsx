import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/metadata";

export const metadata: Metadata = generatePageMetadata({
  title: "Links & Social Media",
  description:
    "Find Shardendu Sankritya Mishra everywhere: Holdfast, the blog and design system, Instagram, X, LinkedIn, YouTube, GitHub, GitLab, LeetCode and Medium.",
  path: "/links",
  keywords: [
    "Shardendu Sankritya Mishra Links",
    "Social Media Links",
    "Developer Links",
    "GitHub Profile",
    "LinkedIn Profile",
    "X Profile",
    "Holdfast",
    "Instagram",
    "LeetCode Profile",
    "Contact Shardendu Sankritya Mishra",
    "Developer Portfolio Links",
    "Tech Blog",
    "Coding Projects",
    "Connect With Developer",
    "Social Links",
    "Link Tree",
    "All Social Links",
    "Professional Network",
    "Coding Platforms",
    "Developer Community",
  ],
});

export default function LinksLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex-1 min-h-screen bg-transparent relative">
      <div className="container mx-auto px-4 py-6 relative z-10 max-w-7xl">
        {children}
      </div>
    </main>
  );
}
