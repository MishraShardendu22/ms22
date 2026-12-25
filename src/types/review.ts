export type ReviewStatus = "pending" | "approved" | "changes" | "denied";

export interface ReviewMedia {
  kind: "image" | "video";
  hash: string;
  poster?: string;
  alt?: string;
  width: number;
  height: number;
  /** Which post of a thread shows it, counted from 0. */
  part?: number;
  /** Full length of a video. Copies made before 25 Dec 2026 do not have it. */
  seconds?: number;
  /** The real file in words, such as "3840 × 2160, 1.5 GB". The page shows a smaller copy. */
  original?: string;
}

export interface ReviewDecision {
  status: ReviewStatus;
  comment: string;
  revision: string;
  decided_at: string;
}

export interface ReviewPost {
  id: string;
  title: string;
  platform: "Instagram" | "YouTube" | "X" | "LinkedIn" | "Blog";
  format: string;
  pillar: string;
  /** YYYY-MM-DD, or empty when the post has no day yet. */
  date: string;
  board_status: string;
  /** The caption, or one entry per post in a thread. */
  parts: string[];
  article?: string;
  slides: string[];
  extra: { label: string; text: string }[];
  media: ReviewMedia[];
  media_state: "final" | "storyboard" | "missing" | "none";
  media_note: string;
  needs: string;
  /** Why the post is not done yet, for example open blanks. */
  unfinished?: string;
  questions: string[];
  /** Day the owner said yes in chat, before this page existed. */
  chat_yes: string;
  revision: string;
  status: ReviewStatus;
  /** The last answer. It may be about an older version: then status is pending. */
  decision?: ReviewDecision;
}
