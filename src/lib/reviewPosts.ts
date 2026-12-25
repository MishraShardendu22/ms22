import type { ReviewPost, ReviewStatus } from "@/types/review";

export const NO_DATE = "none";

export interface ReviewWeek {
  /** The Monday as YYYY-MM-DD, or NO_DATE. */
  key: string;
  label: string;
  posts: ReviewPost[];
  waiting: number;
}

const DAY = 86_400_000;
const parse = (date: string) => new Date(`${date}T00:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);
const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  parse(date).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });

export const dayLabel = (date: string) =>
  format(date, { weekday: "long", day: "numeric", month: "long" });
export const shortDay = (date: string) =>
  format(date, { weekday: "short", day: "numeric", month: "short" });

export function mondayOf(date: string): string {
  const day = parse(date);
  return iso(new Date(day.getTime() - ((day.getUTCDay() + 6) % 7) * DAY));
}

function weekLabel(monday: string): string {
  const sunday = iso(new Date(parse(monday).getTime() + 6 * DAY));
  const sameMonth = monday.slice(0, 7) === sunday.slice(0, 7);
  const from = format(
    monday,
    sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" },
  );
  return `${from} – ${format(sunday, { day: "numeric", month: "short" })}`;
}

const ORDER = ["YouTube", "Instagram", "LinkedIn", "X", "Blog"];

/** Weeks in order, Monday to Sunday, then the posts that have no day yet. */
export function groupWeeks(posts: ReviewPost[]): ReviewWeek[] {
  const weeks = new Map<string, ReviewPost[]>();
  for (const post of posts) {
    const key = post.date ? mondayOf(post.date) : NO_DATE;
    weeks.set(key, [...(weeks.get(key) ?? []), post]);
  }
  return [...weeks.entries()]
    .sort(([a], [b]) =>
      a === NO_DATE ? 1 : b === NO_DATE ? -1 : a.localeCompare(b),
    )
    .map(([key, list]) => ({
      key,
      label: key === NO_DATE ? "Spare posts" : weekLabel(key),
      posts: list.sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          ORDER.indexOf(a.platform) - ORDER.indexOf(b.platform) ||
          a.id.localeCompare(b.id),
      ),
      waiting: list.filter((post) => post.status === "pending").length,
    }));
}

/** The first week from today on that still has something to check. */
export function firstOpenWeek(weeks: ReviewWeek[], today: string): string {
  const now = mondayOf(today);
  const open = weeks.find(
    (week) => week.key !== NO_DATE && week.key >= now && week.waiting > 0,
  );
  return (
    (open ?? weeks.find((week) => week.waiting > 0) ?? weeks[0])?.key ?? NO_DATE
  );
}

export function countStatus(posts: ReviewPost[]): Record<ReviewStatus, number> {
  const count = { pending: 0, approved: 0, changes: 0, denied: 0 };
  for (const post of posts) count[post.status]++;
  return count;
}

/** True when the owner already answered, and the post was changed after that. */
export const isNewVersion = (post: ReviewPost) =>
  post.status === "pending" &&
  !!post.decision &&
  post.decision.status !== "pending" &&
  post.decision.revision !== post.revision;

/** True when the post asks the owner something, so a yes can carry an answer. */
export const hasQuestion = (post: ReviewPost) =>
  !!post.needs || post.questions.length > 0;

/** A length as players write it: 4:52, or 1:02:05. */
export function clock(seconds: number): string {
  const all = Math.round(seconds);
  const parts = [Math.floor(all / 3600), Math.floor(all / 60) % 60, all % 60];
  if (!parts[0]) parts.shift();
  return parts
    .map((part, index) => (index ? `${part}`.padStart(2, "0") : part))
    .join(":");
}

export const isWideVideo = ({ media: [first] }: ReviewPost) =>
  first?.kind === "video" && first.width > first.height;

export interface TextPiece {
  text: string;
  link: boolean;
}

/** Splits text so links, @names and #tags can be coloured like the real apps do. */
export function splitLinks(text: string): TextPiece[] {
  const pattern =
    /(https?:\/\/[^\s)]+|(?<![\w/@.])(?:[\w-]+\.)+(?:dev|com|org|gp|io)(?:\/[^\s),]*)?|(?<![\w&/])[#@][A-Za-z_]\w*)/g;
  const pieces: TextPiece[] = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const found = match[0].replace(/[.,;:!?]+$/, "");
    if (match.index > last)
      pieces.push({ text: text.slice(last, match.index), link: false });
    pieces.push({ text: found, link: true });
    last = match.index + found.length;
  }
  if (last < text.length) pieces.push({ text: text.slice(last), link: false });
  return pieces;
}

export interface Article {
  title: string;
  subtitle: string;
  tags: string[];
  body: string;
}

/** Articles start with TITLE:, SUBTITLE: and TAGS: lines, then Markdown. */
export function parseArticle(source: string): Article {
  const head: Record<string, string> = {};
  let body = source.trim();
  for (;;) {
    const line = /^([A-Z][A-Z ]+):[ \t]*(.*)(?:\n+|$)/.exec(body);
    if (!line) break;
    head[line[1]] = line[2].trim();
    body = body.slice(line[0].length);
  }
  return {
    title: head.TITLE ?? "",
    subtitle: head.SUBTITLE ?? "",
    tags: (head.TAGS ?? "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    body,
  };
}
