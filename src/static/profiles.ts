/**
 * Single source of truth for every public profile URL.
 * The footer, the hero channels, the /links page and the JSON-LD `sameAs`
 * lists all read from here, so a handle changes in one place.
 */
export const PROFILES = {
  github: "https://github.com/MishraShardendu22",
  githubLearning: "https://github.com/ShardenduMishra22",
  gitlab: "https://gitlab.com/shardendumishra01",
  linkedin: "https://www.linkedin.com/in/mishrashardendu22/",
  x: "https://x.com/Shardendu_M",
  /** Public build log: gym, Holdfast, engineering mistakes. */
  instagram: "https://www.instagram.com/shardendumishra22/",
  /** Personal account. */
  instagramPersonal: "https://www.instagram.com/mishrashardendu22/",
  youtube: "https://www.youtube.com/@mishrashardendu22",
  leetcode: "https://leetcode.com/u/MishraShardendu22/",
  medium: "https://medium.com/@shardendumishra01",
  devto: "https://dev.to/mishrashardendu22",
  hashnode: "https://hashnode.com/@mishrashardendu22",
  reddit: "https://www.reddit.com/user/SouLVaGeTa/",
  telegram: "https://t.me/MishraShardendu22",
  discord: "https://discord.com/users/shardendumishra_22",
  gravatar: "https://gravatar.com/personahonestly8a347f9823",
} as const;

/** Profiles that identify the person, for JSON-LD `sameAs`. */
export const IDENTITY_PROFILE_URLS: string[] = [
  PROFILES.github,
  PROFILES.githubLearning,
  PROFILES.gitlab,
  PROFILES.linkedin,
  PROFILES.x,
  PROFILES.instagram,
  PROFILES.youtube,
  PROFILES.leetcode,
  PROFILES.medium,
  PROFILES.devto,
  PROFILES.hashnode,
  PROFILES.reddit,
  PROFILES.telegram,
];
