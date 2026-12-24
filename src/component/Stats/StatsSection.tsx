import { Suspense } from "react";
import {
  FALLBACK_GITHUB_CALENDAR,
  FALLBACK_GITHUB_PROFILE,
} from "@/static/githubData";
import { GitHubContributionGraph } from "./GitHubContributionGraph";
import { GitHubProfileCard } from "./GitHubProfileCard";
import {
  getSharedGitHubCalendar,
  getSharedGitHubProfile,
  getSharedGitHubStars,
} from "./githubStats";

const FALLBACK_STARS = 684;

async function GitHubProfileSection() {
  const [profile, stars] = await Promise.all([
    getSharedGitHubProfile().catch(() => FALLBACK_GITHUB_PROFILE),
    getSharedGitHubStars().catch(() => FALLBACK_STARS),
  ]);
  return <GitHubProfileCard github={profile} stars={stars} />;
}

async function ContributionGraphSection() {
  const calendar = await getSharedGitHubCalendar().catch(
    () => FALLBACK_GITHUB_CALENDAR,
  );
  return <GitHubContributionGraph calendar={calendar} />;
}

function CardSkeleton() {
  return (
    <div className="bg-[#161311] border border-[#2f2923] rounded-2xl p-6 animate-pulse h-full flex-1">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 bg-[#1e1a16] rounded-lg" />
        <div className="space-y-2">
          <div className="w-32 h-4 bg-[#1e1a16] rounded" />
          <div className="w-24 h-3 bg-[#1e1a16] rounded" />
        </div>
      </div>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="h-16 bg-[#1e1a16] rounded-lg" />
          <div className="h-16 bg-[#1e1a16] rounded-lg" />
        </div>
        <div className="h-16 bg-[#1e1a16] rounded-lg" />
      </div>
    </div>
  );
}

// Wide card skeleton for contribution graph section
function WideCardSkeleton() {
  return (
    <div className="bg-[#161311] border border-[#2f2923] rounded-2xl p-6 animate-pulse h-full flex-1">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 bg-[#1e1a16] rounded-lg" />
        <div className="space-y-2">
          <div className="w-40 h-4 bg-[#1e1a16] rounded" />
          <div className="w-32 h-3 bg-[#1e1a16] rounded" />
        </div>
      </div>
      <div className="h-64 bg-[#1e1a16] rounded-lg" />
    </div>
  );
}

export async function StatsSection() {
  return (
    <section className="relative py-6 sm:py-8 md:py-12 px-4 sm:px-6 md:px-8 bg-transparent">
      <div className="container mx-auto max-w-7xl w-full relative z-10">
        <div className="text-center mb-6 md:mb-8 px-2">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-normal font-serif bg-linear-to-r from-[#f3ebdd] via-[#d9a55b] to-[#e6b56c] bg-clip-text text-transparent mb-3 md:mb-4">
            Coding Statistics &amp; Activity
          </h2>
          <p className="text-[#8e8374] text-xs sm:text-sm md:text-base max-w-2xl mx-auto px-4">
            Live telemetry of GitHub contributions and open-source activity
          </p>
        </div>

        {/* 30% - 70% Side-by-Side Ratio Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-4 sm:gap-5 md:gap-6 items-stretch">
          <div className="lg:col-span-3 h-full flex flex-col">
            <Suspense fallback={<CardSkeleton />}>
              <div className="h-full flex flex-col flex-1">
                <GitHubProfileSection />
              </div>
            </Suspense>
          </div>

          <div className="lg:col-span-7 h-full flex flex-col">
            <Suspense fallback={<WideCardSkeleton />}>
              <div className="h-full flex flex-col flex-1">
                <ContributionGraphSection />
              </div>
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}
