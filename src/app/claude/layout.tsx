import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/metadata";

export const metadata: Metadata = generatePageMetadata({
  title: "Claude Code Usage",
  description:
    "How I use Claude Code: tokens per model, daily activity, sessions and tool calls, exported nightly from my machine to GitHub.",
  path: "/claude",
  keywords: ["claude code", "ai coding", "token usage", "anthropic", "claude"],
});

export default function ClaudeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
