import { ChevronDown, Grid3x3, LayoutList, LogOut, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { signOut } from "@/lib/reviewClient";
import {
  countStatus,
  dayLabel,
  firstOpenWeek,
  groupWeeks,
  shortDay,
} from "@/lib/reviewPosts";
import type { ReviewPost, ReviewStatus } from "@/types/review";
import FocusReview from "./FocusReview";
import { MediaItem } from "./PostParts";
import { ReviewCard } from "./ReviewCard";
import SaveStatus from "./SaveStatus";
import { useReviewPosts } from "./useReviewPosts";
import WeekBar, { chip } from "./WeekBar";

const PLATFORMS = ["Instagram", "YouTube", "X", "LinkedIn", "Blog"] as const;
const SHOW: { value: ReviewStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "To check" },
  { value: "approved", label: "Approved" },
  { value: "changes", label: "Changes" },
  { value: "denied", label: "Refused" },
];

/** The profile grid on Instagram: newest first, three in a row, cover slides only. */
function InstagramGrid({ posts }: { posts: ReviewPost[] }) {
  const feed = posts
    .filter(
      (post) =>
        post.platform === "Instagram" && post.date && post.status !== "denied",
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="mx-auto max-w-2xl">
      {feed.length > 0 && (
        <p className="pb-3 text-center text-sm text-ink-muted">
          Your Instagram profile on {dayLabel(feed[0].date)}, newest post first.
        </p>
      )}
      <div className="grid grid-cols-3 gap-0.5">
        {feed.map((post) => {
          const cover = post.media[0];
          return (
            <figure
              key={post.id}
              title={post.title}
              className="relative aspect-[4/5] overflow-hidden bg-[#0f1115]"
            >
              {cover ? (
                <MediaItem
                  media={
                    cover.kind === "video" && cover.poster
                      ? { ...cover, kind: "image", hash: cover.poster }
                      : cover
                  }
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full items-center justify-center p-2 text-center text-xs text-neutral-400">
                  {post.title}
                </span>
              )}
              <figcaption className="absolute left-2 top-2 rounded bg-black/70 px-1.5 py-0.5 text-[11px] text-white">
                {shortDay(post.date)}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}

export default function ReviewDesk({
  onSignedOut,
}: {
  onSignedOut: () => void;
}) {
  const { posts, failed, load, decide, ...saving } =
    useReviewPosts(onSignedOut);
  const [chosen, setWeek] = useState("");
  const [platform, setPlatform] = useState("");
  const [show, setShow] = useState<ReviewStatus | "all">("all");
  const [view, setView] = useState<"week" | "grid">("week");
  const [queue, setQueue] = useState<string[] | null>(null);
  /** Posts answered in this view stay in it, so a wrong tap can be undone. */
  const [fresh, setFresh] = useState<string[]>([]);

  const answer = (post: ReviewPost, status: ReviewStatus, comment: string) => {
    setFresh((ids) => [...ids, post.id]);
    decide(post, status, comment);
  };

  const weeks = useMemo(() => groupWeeks(posts ?? []), [posts]);
  // The first open week is chosen once, so answering its last post does not turn the page.
  const start = useRef("");
  useEffect(() => {
    if (start.current || weeks.length === 0) return;
    start.current = firstOpenWeek(
      weeks,
      new Date().toLocaleDateString("en-CA"),
    );
    setWeek(start.current);
  }, [weeks]);

  if (failed) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-xl font-bold">The posts did not load</p>
        <p className="text-ink-secondary">
          The server did not answer. Try again in a minute.
        </p>
        <button
          type="button"
          onClick={load}
          className="h-12 rounded-lg bg-accent px-6 font-bold text-ink-inverse"
        >
          Try again
        </button>
      </div>
    );
  }
  if (!posts) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        <p className="text-ink-muted">
          Loading your posts. The first time can take a minute.
        </p>
      </div>
    );
  }
  if (posts.length === 0) {
    return (
      <p className="py-20 text-center text-ink-muted">
        Nothing to check right now.
      </p>
    );
  }

  const current = weeks.find((item) => item.key === chosen) ?? weeks[0];
  const count = countStatus(current.posts);
  const answered = current.posts.length - count.pending;
  const shown = current.posts.filter(
    (post) =>
      (!platform || post.platform === platform) &&
      (show === "all" || post.status === show || fresh.includes(post.id)),
  );
  const onPlatform = (name: string) =>
    current.posts.filter((post) => post.platform === name).length;
  /** Only the ones this week has, and the one that is switched on. */
  const platforms = PLATFORMS.filter(
    (name) => name === platform || onPlatform(name) > 0,
  );
  const toCheck = current.posts.filter(
    (post) =>
      post.status === "pending" && (!platform || post.platform === platform),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="kicker">Content plan</div>
          <h1 className="page-title">Review</h1>
          <p className="mt-1.5 text-ink-secondary">
            Every post as it will look. Nothing goes out without your approval.
          </p>
        </div>
        <div className="flex h-12 gap-2">
          <fieldset
            className="flex rounded-lg border border-border bg-bg-100 p-1"
            aria-label="View"
          >
            {(
              [
                ["week", "Week", LayoutList],
                ["grid", "Instagram grid", Grid3x3],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className={`flex min-h-0! items-center gap-2 rounded-md px-3 text-sm font-medium ${view === value ? "bg-bg-300 text-ink" : "text-ink-muted hover:text-ink"}`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" /> {label}
              </button>
            ))}
          </fieldset>
          <button
            type="button"
            onClick={() =>
              signOut().then(onSignedOut, () =>
                saving.setNotice("Signing out did not work. Try again."),
              )
            }
            className="flex items-center justify-center gap-2 rounded-lg border border-border bg-bg-100 px-3.5 text-sm font-medium text-ink-muted hover:text-ink"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only lg:not-sr-only">Sign out</span>
          </button>
        </div>
      </div>

      {view === "grid" ? (
        <InstagramGrid posts={posts} />
      ) : (
        <>
          <WeekBar
            weeks={weeks}
            current={current.key}
            onPick={(key) => {
              setWeek(key);
              setFresh([]);
            }}
          />

          <div className="rounded-xl border border-border bg-bg-100 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xl font-bold">
                  {answered} of {current.posts.length} checked
                </p>
                <p className="mt-0.5 text-sm text-ink-muted">
                  {count.approved} approved, {count.changes} to change,{" "}
                  {count.denied} refused
                </p>
              </div>
              {toCheck.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQueue(toCheck.map((post) => post.id))}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-accent px-6 font-bold text-ink-inverse hover:bg-accent-hover sm:w-auto"
                >
                  <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                  Check {toCheck.length} one by one
                </button>
              )}
            </div>
            <div className="mt-4 flex h-1.5 overflow-hidden rounded-full bg-bg-300">
              {(
                [
                  ["approved", "bg-emerald-500"],
                  ["changes", "bg-amber-400"],
                  ["denied", "bg-red-500"],
                ] as const
              ).map(([status, colour]) => (
                <div
                  key={status}
                  className={`transition-[width] ${colour}`}
                  style={{
                    width: `${(count[status] / current.posts.length) * 100}%`,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {platforms.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={platform === name}
                onClick={() => {
                  setPlatform(platform === name ? "" : name);
                  setFresh([]);
                }}
                className={chip(platform === name)}
              >
                {name}
                <span className="ml-2 text-xs tabular-nums opacity-70">
                  {onPlatform(name)}
                </span>
              </button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-sm text-ink-muted">
              Show
              <span className="relative">
                <select
                  value={show}
                  onChange={(event) => {
                    setShow(event.currentTarget.value as ReviewStatus | "all");
                    setFresh([]);
                  }}
                  className="h-10 appearance-none rounded-full border border-border bg-bg-100 pl-4 pr-10 text-ink"
                >
                  {SHOW.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                  aria-hidden="true"
                />
              </span>
            </label>
          </div>

          {shown.length === 0 && (
            <p className="py-16 text-center text-ink-muted">
              No posts here with this filter.
            </p>
          )}
          <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {shown.map((post) => (
              <ReviewCard key={post.id} post={post} onDecide={answer} />
            ))}
          </ul>
        </>
      )}

      <SaveStatus {...saving} />
      {queue && (
        <FocusReview
          posts={queue.flatMap(
            (id) => posts.find((post) => post.id === id) ?? [],
          )}
          onDecide={answer}
          onClose={() => setQueue(null)}
          waiting={saving.waiting}
        >
          <SaveStatus {...saving} />
        </FocusReview>
      )}
    </div>
  );
}
