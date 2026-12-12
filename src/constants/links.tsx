import { SUBDOMAINS } from "@/static/data";
import { PROFILES } from "@/static/profiles";

export type LinkPlatform =
  | "site"
  | "holdfast"
  | "github"
  | "gitlab"
  | "linkedin"
  | "x"
  | "instagram"
  | "youtube"
  | "leetcode"
  | "medium"
  | "devto"
  | "hashnode"
  | "reddit"
  | "telegram"
  | "discord"
  | "gravatar";

export type LinkCategory = "projects" | "social" | "coding";

export interface SocialLink {
  url: string;
  name: string;
  /** Drives the icon and colours on /links. */
  platform: LinkPlatform;
  username: string;
  description: string;
  category: LinkCategory;
  /** Short label shown next to the name. */
  tag: string;
}

const host = (url: string) =>
  url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** Display order: products, then social, then code. */
export const LINK_CATEGORIES: Record<LinkCategory, string> = {
  projects: "Products & sites",
  social: "Social",
  coding: "Code & writing",
};

export const SOCIAL_LINKS: SocialLink[] = [
  // Products & sites
  {
    name: "Holdfast",
    platform: "holdfast",
    tag: "Product",
    username: host(SUBDOMAINS.holdfast),
    url: SUBDOMAINS.holdfast,
    category: "projects",
    description:
      "GitHub backups I'm building in public. Self-hosted, so I learn every way it can break.",
  },
  {
    name: "Holdfast Docs",
    platform: "site",
    tag: "Docs",
    username: host(SUBDOMAINS.docs),
    url: SUBDOMAINS.docs,
    category: "projects",
    description:
      "How Holdfast works, how to run it, and what I got wrong on the way.",
  },
  {
    name: "Observatory UI",
    platform: "site",
    tag: "Design system",
    username: host(SUBDOMAINS.design),
    url: SUBDOMAINS.design,
    category: "projects",
    description: "The design system behind Holdfast and this site.",
  },
  {
    name: "Blog",
    platform: "site",
    tag: "Writing",
    username: host(SUBDOMAINS.blogs),
    url: SUBDOMAINS.blogs,
    category: "projects",
    description:
      "Long-form notes on what I built, what broke, and what I learned.",
  },
  {
    name: "GitHub Backup v1",
    platform: "site",
    tag: "Archive",
    username: host(SUBDOMAINS.github),
    url: SUBDOMAINS.github,
    category: "projects",
    description:
      "The first version of the backup tool, kept frozen as it shipped.",
  },
  {
    name: "Frozen UI",
    platform: "site",
    tag: "Archive",
    username: host(SUBDOMAINS.frozenUi),
    url: SUBDOMAINS.frozenUi,
    category: "projects",
    description: "My old portfolio, frozen so you can see where I started.",
  },
  // Social
  {
    name: "Instagram",
    platform: "instagram",
    tag: "Build log",
    username: "@shardendumishra22",
    url: PROFILES.instagram,
    category: "social",
    description: "Build log: gym, Holdfast, engineering mistakes.",
  },
  {
    name: "X",
    platform: "x",
    tag: "Daily notes",
    username: "@Shardendu_M",
    url: PROFILES.x,
    category: "social",
    description: "Short notes on what I'm building and debugging.",
  },
  {
    name: "LinkedIn",
    platform: "linkedin",
    tag: "Work",
    username: "@mishrashardendu22",
    url: PROFILES.linkedin,
    category: "social",
    description: "Work history and longer write-ups.",
  },
  {
    name: "YouTube",
    platform: "youtube",
    tag: "Video",
    username: "@mishrashardendu22",
    url: PROFILES.youtube,
    category: "social",
    description: "Demos and walkthroughs.",
  },
  {
    name: "Instagram (personal)",
    platform: "instagram",
    tag: "Personal",
    username: "@mishrashardendu22",
    url: PROFILES.instagramPersonal,
    category: "social",
    description: "Personal.",
  },
  {
    name: "Reddit",
    platform: "reddit",
    tag: "Discussions",
    username: "u/SouLVaGeTa",
    url: PROFILES.reddit,
    category: "social",
    description: "Questions I asked and threads I learned from.",
  },
  {
    name: "Telegram",
    platform: "telegram",
    tag: "Direct",
    username: "@MishraShardendu22",
    url: PROFILES.telegram,
    category: "social",
    description: "The quickest way to reach me.",
  },
  {
    name: "Discord",
    platform: "discord",
    tag: "Community",
    username: "shardendumishra_22",
    url: PROFILES.discord,
    category: "social",
    description: "Dev communities I hang out in.",
  },
  {
    name: "Gravatar",
    platform: "gravatar",
    tag: "Contact card",
    username: "personahonestly8a347f9823",
    url: PROFILES.gravatar,
    category: "social",
    description: "My contact card in one place.",
  },
  // Code & writing
  {
    name: "GitHub",
    platform: "github",
    tag: "Main",
    username: "@MishraShardendu22",
    url: PROFILES.github,
    category: "coding",
    description: "Everything I build, including the parts that didn't work.",
  },
  {
    name: "GitHub (learning)",
    platform: "github",
    tag: "Learning",
    username: "@ShardenduMishra22",
    url: PROFILES.githubLearning,
    category: "coding",
    description: "Practice repos and experiments from learning new things.",
  },
  {
    name: "GitLab",
    platform: "gitlab",
    tag: "Mirror",
    username: "@shardendumishra01",
    url: PROFILES.gitlab,
    category: "coding",
    description: "Mirrors and the odd project that lives on GitLab.",
  },
  {
    name: "LeetCode",
    platform: "leetcode",
    tag: "Practice",
    username: "@MishraShardendu22",
    url: PROFILES.leetcode,
    category: "coding",
    description: "Problem-solving practice.",
  },
  {
    name: "Medium",
    platform: "medium",
    tag: "Writing",
    username: "@shardendumishra01",
    url: PROFILES.medium,
    category: "coding",
    description: "Articles, cross-posted from the blog.",
  },
  {
    name: "DEV",
    platform: "devto",
    tag: "Writing",
    username: "@mishrashardendu22",
    url: PROFILES.devto,
    category: "coding",
    description: "Short posts and cross-posts for the DEV community.",
  },
  {
    name: "Hashnode",
    platform: "hashnode",
    tag: "Writing",
    username: "@mishrashardendu22",
    url: PROFILES.hashnode,
    category: "coding",
    description: "Engineering notes and cross-posts from the blog.",
  },
];
