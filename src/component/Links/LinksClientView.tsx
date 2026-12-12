"use client";

import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Globe,
  QrCode,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";
import {
  DevToIcon,
  DiscordIcon,
  GitHubIcon,
  GitLabIcon,
  HashnodeIcon,
  InstagramIcon,
  LeetCodeIcon,
  LinkedInIcon,
  MediumIcon,
  RedditIcon,
  TelegramIcon,
  TwitterXIcon,
  YouTubeIcon,
} from "@/component/Icons";
import {
  LINK_CATEGORIES,
  type LinkCategory,
  type LinkPlatform,
  SOCIAL_LINKS,
  type SocialLink,
} from "@/constants";
import { CDN_SHARDENDU_QR_AVIF } from "@/static/cdn";

interface PlatformStyle {
  icon: React.ComponentType<{ className?: string }>;
  badgeBg: string;
  iconBg: string;
  borderHover: string;
  glowGradient: string;
  accentText: string;
}

function getPlatformStyle(platform: LinkPlatform): PlatformStyle {
  switch (platform) {
    case "github":
      return {
        icon: GitHubIcon,
        badgeBg: "bg-[#8957e5]/15 text-[#c29bfd] border-[#8957e5]/35",
        iconBg: "bg-[#8957e5]/10 text-[#c29bfd] border-[#8957e5]/30",
        borderHover: "hover:border-[#8957e5]/50",
        glowGradient:
          "from-[#8957e5]/25 via-[rgba(137,87,229,0.08)] to-transparent",
        accentText: "text-[#c29bfd]",
      };
    case "linkedin":
      return {
        icon: LinkedInIcon,
        badgeBg: "bg-[#0a66c2]/15 text-[#70b5f9] border-[#0a66c2]/35",
        iconBg: "bg-[#0a66c2]/10 text-[#70b5f9] border-[#0a66c2]/30",
        borderHover: "hover:border-[#0a66c2]/50",
        glowGradient:
          "from-[#0a66c2]/25 via-[rgba(10,102,194,0.08)] to-transparent",
        accentText: "text-[#70b5f9]",
      };
    case "x":
      return {
        icon: TwitterXIcon,
        badgeBg: "bg-[#f3ebdd]/10 text-[#f3ebdd] border-[#f3ebdd]/30",
        iconBg: "bg-[#f3ebdd]/10 text-[#f3ebdd] border-[#f3ebdd]/30",
        borderHover: "hover:border-[#f3ebdd]/45",
        glowGradient:
          "from-[#f3ebdd]/20 via-[rgba(243,235,221,0.05)] to-transparent",
        accentText: "text-[#f3ebdd]",
      };
    case "instagram":
      return {
        icon: InstagramIcon,
        badgeBg: "bg-[#e1306c]/15 text-[#ff7597] border-[#e1306c]/35",
        iconBg:
          "bg-gradient-to-tr from-[#fd1d1d]/20 via-[#e1306c]/20 to-[#fcb045]/20 text-[#ff7597] border-[#e1306c]/30",
        borderHover: "hover:border-[#e1306c]/50",
        glowGradient:
          "from-[#e1306c]/25 via-[rgba(253,29,29,0.08)] to-transparent",
        accentText: "text-[#ff7597]",
      };
    case "youtube":
      return {
        icon: YouTubeIcon,
        badgeBg: "bg-[#ff0000]/15 text-[#ff6b6b] border-[#ff0000]/35",
        iconBg: "bg-[#ff0000]/10 text-[#ff6b6b] border-[#ff0000]/30",
        borderHover: "hover:border-[#ff0000]/50",
        glowGradient:
          "from-[#ff0000]/25 via-[rgba(255,0,0,0.08)] to-transparent",
        accentText: "text-[#ff6b6b]",
      };
    case "leetcode":
      return {
        icon: LeetCodeIcon,
        badgeBg: "bg-[#ffa116]/15 text-[#ffbe53] border-[#ffa116]/35",
        iconBg: "bg-[#ffa116]/10 text-[#ffbe53] border-[#ffa116]/30",
        borderHover: "hover:border-[#ffa116]/50",
        glowGradient:
          "from-[#ffa116]/25 via-[rgba(255,161,22,0.08)] to-transparent",
        accentText: "text-[#ffbe53]",
      };
    case "discord":
      return {
        icon: DiscordIcon,
        badgeBg: "bg-[#5865f2]/15 text-[#9da5ff] border-[#5865f2]/35",
        iconBg: "bg-[#5865f2]/10 text-[#9da5ff] border-[#5865f2]/30",
        borderHover: "hover:border-[#5865f2]/50",
        glowGradient:
          "from-[#5865f2]/25 via-[rgba(88,101,242,0.08)] to-transparent",
        accentText: "text-[#9da5ff]",
      };
    case "reddit":
      return {
        icon: RedditIcon,
        badgeBg: "bg-[#ff4500]/15 text-[#ff7744] border-[#ff4500]/35",
        iconBg: "bg-[#ff4500]/10 text-[#ff7744] border-[#ff4500]/30",
        borderHover: "hover:border-[#ff4500]/50",
        glowGradient:
          "from-[#ff4500]/25 via-[rgba(255,69,0,0.08)] to-transparent",
        accentText: "text-[#ff7744]",
      };
    case "telegram":
      return {
        icon: TelegramIcon,
        badgeBg: "bg-[#24a1de]/15 text-[#68c7f9] border-[#24a1de]/35",
        iconBg: "bg-[#24a1de]/10 text-[#68c7f9] border-[#24a1de]/30",
        borderHover: "hover:border-[#24a1de]/50",
        glowGradient:
          "from-[#24a1de]/25 via-[rgba(36,161,222,0.08)] to-transparent",
        accentText: "text-[#68c7f9]",
      };
    case "gravatar":
      return {
        icon: Globe,
        badgeBg: "bg-[#1e8cbe]/15 text-[#54b8e6] border-[#1e8cbe]/35",
        iconBg: "bg-[#1e8cbe]/10 text-[#54b8e6] border-[#1e8cbe]/30",
        borderHover: "hover:border-[#1e8cbe]/50",
        glowGradient:
          "from-[#1e8cbe]/25 via-[rgba(30,140,190,0.08)] to-transparent",
        accentText: "text-[#54b8e6]",
      };
    case "gitlab":
      return {
        icon: GitLabIcon,
        badgeBg: "bg-[#fc6d26]/15 text-[#ff9a5c] border-[#fc6d26]/35",
        iconBg: "bg-[#fc6d26]/10 text-[#ff9a5c] border-[#fc6d26]/30",
        borderHover: "hover:border-[#fc6d26]/50",
        glowGradient:
          "from-[#fc6d26]/25 via-[rgba(252,109,38,0.08)] to-transparent",
        accentText: "text-[#ff9a5c]",
      };
    case "medium":
      return {
        icon: MediumIcon,
        badgeBg: "bg-[#f3ebdd]/10 text-[#f3ebdd] border-[#f3ebdd]/30",
        iconBg: "bg-[#f3ebdd]/10 text-[#f3ebdd] border-[#f3ebdd]/30",
        borderHover: "hover:border-[#f3ebdd]/45",
        glowGradient:
          "from-[#f3ebdd]/20 via-[rgba(243,235,221,0.05)] to-transparent",
        accentText: "text-[#f3ebdd]",
      };
    case "devto":
      return {
        icon: DevToIcon,
        badgeBg: "bg-[#f3ebdd]/10 text-[#f3ebdd] border-[#f3ebdd]/30",
        iconBg: "bg-[#f3ebdd]/10 text-[#f3ebdd] border-[#f3ebdd]/30",
        borderHover: "hover:border-[#f3ebdd]/45",
        glowGradient:
          "from-[#f3ebdd]/20 via-[rgba(243,235,221,0.05)] to-transparent",
        accentText: "text-[#f3ebdd]",
      };
    case "hashnode":
      return {
        icon: HashnodeIcon,
        badgeBg: "bg-[#2962ff]/15 text-[#7a9bff] border-[#2962ff]/35",
        iconBg: "bg-[#2962ff]/10 text-[#7a9bff] border-[#2962ff]/30",
        borderHover: "hover:border-[#2962ff]/50",
        glowGradient:
          "from-[#2962ff]/25 via-[rgba(41,98,255,0.08)] to-transparent",
        accentText: "text-[#7a9bff]",
      };
    case "holdfast":
      return {
        icon: ShieldCheck,
        badgeBg: "bg-[#d9a55b]/20 text-[#e6b56c] border-[#d9a55b]/45",
        iconBg: "bg-[#d9a55b]/15 text-[#e6b56c] border-[#d9a55b]/40",
        borderHover: "hover:border-[#d9a55b]/60",
        glowGradient:
          "from-[#d9a55b]/30 via-[rgba(217,165,91,0.1)] to-transparent",
        accentText: "text-[#e6b56c]",
      };
    default:
      return {
        icon: Globe,
        badgeBg: "bg-[#d9a55b]/15 text-[#d9a55b] border-[#d9a55b]/35",
        iconBg: "bg-[#d9a55b]/10 text-[#d9a55b] border-[#d9a55b]/30",
        borderHover: "hover:border-[#d9a55b]/50",
        glowGradient:
          "from-[#d9a55b]/25 via-[rgba(217,165,91,0.08)] to-transparent",
        accentText: "text-[#d9a55b]",
      };
  }
}

const CATEGORY_ORDER = Object.keys(LINK_CATEGORIES) as LinkCategory[];
const GRAVATAR_URL = "https://gravatar.com/personahonestly8a347f9823";

const CHIP_BASE =
  "px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer";
const CHIP_ACTIVE =
  "bg-[#d9a55b] text-[#0e0c0a] font-semibold shadow-[0_2px_12px_rgba(217,165,91,0.25)]";
const CHIP_IDLE =
  "bg-[#161311] text-[#b9ae9d] hover:text-[#f3ebdd] border border-[#2f2923] hover:bg-[#1e1a16]";

function LinkRow({
  link,
  copied,
  onCopy,
}: {
  link: SocialLink;
  copied: boolean;
  onCopy: () => void;
}) {
  const style = getPlatformStyle(link.platform);
  const Icon = style.icon;

  return (
    <li className="group grid grid-cols-[auto_minmax(0,1fr)] md:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 p-4 sm:p-5 hover:bg-[#1e1a16]/70 transition-colors">
      <div
        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${style.iconBg} transition-colors group-hover:border-[#d9a55b]/50`}
      >
        <Icon className="w-5 h-5" />
      </div>

      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="text-sm sm:text-base font-bold text-[#f3ebdd] font-mono">
            {link.name}
          </h3>
          <span
            className={`inline-block px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-md border ${style.badgeBg}`}
          >
            {link.tag}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-[#b9ae9d] leading-relaxed">
          {link.description}
        </p>
      </div>

      {/* Full width under the text on phones, its own column from md up */}
      <div className="col-span-2 md:col-span-1 flex items-center gap-2 sm:gap-3 min-w-0">
        <div className="flex flex-1 md:flex-none md:w-60 items-center justify-between gap-1.5 min-w-0 px-3 py-1.5 rounded-lg bg-[#1e1a16] border border-[#2f2923] group-hover:border-[#413930]">
          <span className="text-xs font-mono text-[#f3ebdd] select-all truncate">
            {link.username}
          </span>
          <button
            type="button"
            onClick={onCopy}
            className="shrink-0 text-[#8e8374] hover:text-[#d9a55b] p-0.5 cursor-pointer transition-colors"
            aria-label={`Copy ${link.name} handle`}
            title="Copy handle"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${link.name}`}
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#d9a55b] hover:bg-[#e6b56c] text-[#0e0c0a] font-semibold text-xs transition-colors shadow-sm cursor-pointer"
        >
          <span>Open</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </li>
  );
}

export function LinksClientView() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    LinkCategory | "all"
  >("all");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const groups = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return CATEGORY_ORDER.filter(
      (category) => selectedCategory === "all" || selectedCategory === category,
    )
      .map((category) => ({
        category,
        links: SOCIAL_LINKS.filter(
          (link) =>
            link.category === category &&
            (!query ||
              link.name.toLowerCase().includes(query) ||
              link.username.toLowerCase().includes(query) ||
              link.description.toLowerCase().includes(query)),
        ),
      }))
      .filter((group) => group.links.length > 0);
  }, [searchQuery, selectedCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<LinkCategory, number> = {
      projects: 0,
      social: 0,
      coding: 0,
    };
    for (const link of SOCIAL_LINKS) counts[link.category]++;
    return counts;
  }, []);

  return (
    <div className="w-full relative z-10">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8 pb-6 border-b border-[#2f2923]">
        <div>
          <div className="kicker mb-1">Links</div>
          <h1 className="page-title text-3xl sm:text-4xl lg:text-5xl text-[#f3ebdd] font-serif tracking-tight m-0">
            Find me, follow the <em>build</em>.
          </h1>
          <p className="text-sm text-[#8e8374] mt-2 max-w-2xl">
            What I&apos;m building, where I post about it, and my code. I&apos;m
            a curious engineer: I build things, break them, and share what I
            learn.
          </p>
        </div>

        <a
          href="#qr-passport"
          className="self-start sm:self-auto shrink-0 whitespace-nowrap inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#161311] hover:bg-[#1e1a16] border border-[#2f2923] text-[#b9ae9d] hover:text-[#f3ebdd] hover:border-[#413930] transition-all text-xs font-medium shadow-sm"
        >
          <QrCode className="w-4 h-4 text-[#d9a55b]" />
          <span>Digital ID Passport</span>
        </a>
      </header>

      {/* Filters wrap instead of scrolling, so no chip is ever cut off */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-8">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            aria-pressed={selectedCategory === "all"}
            className={`${CHIP_BASE} ${selectedCategory === "all" ? CHIP_ACTIVE : CHIP_IDLE}`}
          >
            All ({SOCIAL_LINKS.length})
          </button>
          {CATEGORY_ORDER.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              aria-pressed={selectedCategory === category}
              className={`${CHIP_BASE} ${selectedCategory === category ? CHIP_ACTIVE : CHIP_IDLE}`}
            >
              {LINK_CATEGORIES[category]} ({categoryCounts[category]})
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8374]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search links or handles..."
            aria-label="Search links or handles"
            className="w-full pl-9 pr-8 py-2 rounded-lg bg-[#161311] border border-[#2f2923] text-xs text-[#f3ebdd] placeholder-[#8e8374] focus:outline-none focus:border-[#d9a55b] focus:ring-1 focus:ring-[#d9a55b]/40 transition-all font-mono"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8e8374] hover:text-[#f3ebdd] p-1 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {groups.length > 0 ? (
        <div className="space-y-10 mb-16">
          {groups.map((group) => (
            <section
              key={group.category}
              aria-labelledby={`links-${group.category}`}
            >
              <h2
                id={`links-${group.category}`}
                className="kicker mb-3 flex items-center gap-3"
              >
                {LINK_CATEGORIES[group.category]}
                <span className="h-px flex-1 bg-[#2f2923]" aria-hidden="true" />
              </h2>
              <ul className="bg-[#161311] border border-[#2f2923] rounded-2xl overflow-hidden divide-y divide-[#2f2923] shadow-2xl">
                {group.links.map((link) => (
                  <LinkRow
                    key={link.url}
                    link={link}
                    copied={copiedKey === link.url}
                    onCopy={() => handleCopy(link.username, link.url)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 px-4 bg-[#161311] border border-[#2f2923] rounded-2xl mb-16">
          <Search className="w-10 h-10 text-[#8e8374] mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#f3ebdd] mb-1">
            Nothing matches
          </h2>
          <p className="text-xs text-[#8e8374] mb-5">
            No link matches &ldquo;{searchQuery}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
            }}
            className="px-4 py-2 rounded-xl bg-[#d9a55b] hover:bg-[#e6b56c] text-[#0e0c0a] text-xs font-bold transition-colors cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      )}

      {/* Digital ID Passport: two equal halves from lg up, centred stack below */}
      <section
        id="qr-passport"
        aria-label="Digital ID Passport"
        className="relative p-6 sm:p-8 rounded-2xl bg-[#161311] border border-[#2f2923] hover:border-[#d9a55b]/40 shadow-2xl mb-16 overflow-hidden transition-colors"
      >
        <div className="absolute left-1/2 -translate-x-1/2 -bottom-24 w-96 h-64 rounded-full bg-[#d9a55b]/5 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 items-center gap-8 text-center">
          <div className="min-w-0 flex flex-col items-center">
            <div className="flex flex-wrap items-center justify-center gap-2.5 mb-3">
              <span className="px-2.5 py-0.5 bg-[#1e1a16] text-[#d9a55b] text-[11px] font-mono font-semibold rounded-md border border-[#2f2923]">
                {"SEC-ID // GRAVATAR-VERIFIED"}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-400 font-mono font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Available for Consulting &amp; Engagements
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-serif text-[#f3ebdd] tracking-tight mb-2">
              Shardendu Sankritya Mishra &mdash;{" "}
              <em className="italic text-[#d9a55b]">Digital Passport</em>
            </h2>
            <p className="text-xs sm:text-sm text-[#b9ae9d] max-w-md leading-relaxed mb-6">
              Scan the code to save my contact card, or open my Gravatar
              profile.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleCopy(GRAVATAR_URL, "passport-url")}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1e1a16] hover:bg-[#27221c] text-[#f3ebdd] border border-[#2f2923] hover:border-[#413930] text-xs font-semibold transition-all cursor-pointer shadow-sm"
              >
                {copiedKey === "passport-url" ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400">Link copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#d9a55b]" />
                    <span>Copy link</span>
                  </>
                )}
              </button>

              <a
                href={GRAVATAR_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#d9a55b] hover:bg-[#e6b56c] text-[#0e0c0a] text-xs font-bold transition-all shadow-[0_2px_12px_rgba(217,165,91,0.25)] cursor-pointer"
              >
                <span>View Gravatar Profile</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="flex justify-center">
            <div className="p-4 rounded-xl bg-[#0e0c0a] border border-[#2f2923] flex flex-col items-center shadow-lg">
              <div className="relative p-2 rounded-lg bg-white shadow-md">
                <Image
                  src={CDN_SHARDENDU_QR_AVIF}
                  alt="QR code for Shardendu Sankritya Mishra's Gravatar contact card"
                  width={128}
                  height={128}
                  className="w-32 h-32 object-contain block"
                  unoptimized
                  priority
                />
              </div>
              <div className="mt-3 text-center">
                <span className="text-xs font-mono font-medium text-[#f3ebdd] block">
                  @Shardendu_Mishra
                </span>
                <span className="text-[10px] text-[#8e8374] font-mono">
                  Scan to add contact
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
