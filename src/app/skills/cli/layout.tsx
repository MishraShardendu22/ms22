import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/metadata";

export const metadata: Metadata = generatePageMetadata({
  title: "skills-sync CLI Tool Guide & Documentation",
  description:
    "Complete documentation and installation guide for skills-sync — the autonomous AI agent skills cross-repository synchronization engine by Shardendu Sankritya Mishra.",
  path: "/skills/cli",
  keywords: [
    "skills-sync",
    "skills-sync cli",
    "agent skills sync",
    "AI agent skills CLI",
    "cross repository sync",
    "SKILL.md",
    "Shardendu Sankritya Mishra",
    "Antigravity skills sync",
    "developer CLI tools",
  ],
});

export default function SkillsCliLayout({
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
