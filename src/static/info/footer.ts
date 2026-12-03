import { BaseURL, SUBDOMAINS } from "../data";

export const QuickLinks = {
  Project: {
    url: `${BaseURL}/projects`,
    icon: "Folder",
  },
  Skills: {
    url: `${BaseURL}/skills`,
    icon: "Cpu",
  },
  Certification: {
    url: `${BaseURL}/certificates`,
    icon: "Award",
  },
  "RSS Feed": {
    url: `${BaseURL}/feed.xml`,
    icon: "Rss",
  },
};

export const MyWebsites = {
  "Frozen UI": {
    url: SUBDOMAINS.frozenUi,
    name: "Frozen UI",
    icon: "Package",
  },
  "GitHub Backup": {
    url: SUBDOMAINS.github,
    name: "GitHub Backup",
    icon: "Observatory",
  },
  Blogs: {
    url: SUBDOMAINS.blogs,
    name: "Blogs",
    icon: "Code",
  },
  "Observatory UI": {
    url: SUBDOMAINS.design,
    name: "Observatory UI",
    icon: "Cpu",
  },
};

export const SocialMedia = {
  Twitter: {
    url: "https://x.com/Shardendu_M",
    icon: "Twitter",
  },
  LinkedIn: {
    url: "https://www.linkedin.com/in/mishrashardendu22/",
    icon: "LinkedIn",
  },
  YouTube: {
    url: "https://www.youtube.com/@mishrashardendu22",
    icon: "YouTube",
  },
  Instagram: {
    url: "https://www.instagram.com/mishrashardendu22",
    icon: "Instagram",
  },
};

export const CodingProfiles = {
  LeetCode: {
    url: "https://leetcode.com/u/MishraShardendu22/",
    icon: "LeetCode",
  },
  "GitHub Main": {
    url: "https://github.com/MishraShardendu22",
    icon: "GitHub",
  },
  "GitHub Learning": {
    url: "https://github.com/ShardenduMishra22",
    icon: "GitHub",
  },
  Documentation: {
    url: SUBDOMAINS.docs,
    icon: "BookOpen",
  },
};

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
