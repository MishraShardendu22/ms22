import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/metadata";

export const metadata: Metadata = generatePageMetadata({
  title: "Gym Progress",
  description:
    "My strength training progress: every logged set, lift-by-lift load progression, weekly volume, personal records and my current weekly split, updated from my training log on GitHub.",
  path: "/gym",
  keywords: [
    "gym progress",
    "strength training",
    "workout log",
    "personal records",
    "hypertrophy",
    "training split",
  ],
});

export default function GymLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
