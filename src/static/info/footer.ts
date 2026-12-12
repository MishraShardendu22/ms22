import { InternalRoutes, SUBDOMAINS } from "../data";
import { PROFILES } from "../profiles";

export interface FooterLink {
  label: string;
  url: string;
  /** Key into the footer component's icon map. */
  icon: string;
  external?: boolean;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

const blogUrl = `${SUBDOMAINS.blogs.replace(/\/$/, "")}/read`;

/**
 * Footer link columns, in display order. Every external profile URL comes from
 * PROFILES so the footer, /links and the JSON-LD stay in sync.
 */
export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "Explore",
    links: [
      {
        label: "Projects",
        url: InternalRoutes.projects,
        icon: "Folder",
      },
      {
        label: "Experience",
        url: InternalRoutes.experiences,
        icon: "Briefcase",
      },
      {
        label: "Certifications",
        url: InternalRoutes.certificates,
        icon: "Award",
      },
      { label: "Blog", url: blogUrl, icon: "BookOpen", external: true },
      {
        label: "All links",
        url: InternalRoutes.links,
        icon: "Link",
      },
      {
        label: "RSS feed",
        url: InternalRoutes.feed,
        icon: "Rss",
      },
    ],
  },
  {
    title: "Products",
    links: [
      {
        label: "Holdfast",
        url: SUBDOMAINS.holdfast,
        icon: "Shield",
        external: true,
      },
      {
        label: "Holdfast Docs",
        url: SUBDOMAINS.docs,
        icon: "BookOpen",
        external: true,
      },
      {
        label: "Observatory UI",
        url: SUBDOMAINS.design,
        icon: "Cpu",
        external: true,
      },
      // Frozen resume showcase: linked, never changed.
      {
        label: "GitHub Backup v1",
        url: SUBDOMAINS.github,
        icon: "Observatory",
        external: true,
      },
      {
        label: "Frozen UI",
        url: SUBDOMAINS.frozenUi,
        icon: "Package",
        external: true,
      },
    ],
  },
  {
    title: "Social",
    links: [
      {
        label: "Instagram",
        url: PROFILES.instagram,
        icon: "Instagram",
        external: true,
      },
      { label: "X", url: PROFILES.x, icon: "Twitter", external: true },
      {
        label: "LinkedIn",
        url: PROFILES.linkedin,
        icon: "LinkedIn",
        external: true,
      },
      {
        label: "YouTube",
        url: PROFILES.youtube,
        icon: "YouTube",
        external: true,
      },
      {
        label: "Instagram (personal)",
        url: PROFILES.instagramPersonal,
        icon: "Instagram",
        external: true,
      },
    ],
  },
  {
    title: "Code & writing",
    links: [
      { label: "GitHub", url: PROFILES.github, icon: "GitHub", external: true },
      {
        label: "GitHub (learning)",
        url: PROFILES.githubLearning,
        icon: "GitHub",
        external: true,
      },
      { label: "GitLab", url: PROFILES.gitlab, icon: "GitLab", external: true },
      {
        label: "LeetCode",
        url: PROFILES.leetcode,
        icon: "LeetCode",
        external: true,
      },
      { label: "Medium", url: PROFILES.medium, icon: "Medium", external: true },
      {
        label: "DEV",
        url: PROFILES.devto,
        icon: "DevTo",
        external: true,
      },
      {
        label: "Hashnode",
        url: PROFILES.hashnode,
        icon: "Hashnode",
        external: true,
      },
    ],
  },
];

export const images = {
  go: {
    loc: "https://res.cloudinary.com/dkxw15and/image/upload/v1770811044/image-upload-app/elneeu5yf0xgipnjnyq8.svg",
    alt: "Golang Logo",
  },
  fedora: {
    loc: "https://res.cloudinary.com/dkxw15and/image/upload/v1770811044/image-upload-app/s3xrlzfmk9fmtndogtip.svg",
    alt: "Fedora Logo",
  },
};
