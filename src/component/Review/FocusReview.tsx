import { ArrowLeft, ArrowRight, PartyPopper, X } from "lucide-react";
import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { mediaURL } from "@/lib/reviewClient";
import { countStatus, hasQuestion } from "@/lib/reviewPosts";
import type { ReviewPost, ReviewStatus } from "@/types/review";
import { type AskFor, DOUBLE_TAP_MS } from "./DecisionBar";
import { FocusCard } from "./ReviewCard";

interface FocusReviewProps {
  /** The posts to go through, fixed when the review starts. */
  posts: ReviewPost[];
  onDecide: (post: ReviewPost, status: ReviewStatus, comment: string) => void;
  onClose: () => void;
  /** Answers that are not on the server yet. */
  waiting: number;
  /** The save messages: a dialog covers everything outside it. */
  children?: ReactNode;
}

/** Full screen, one post at a time. Every answer moves on to the next post. */
export default function FocusReview({
  posts,
  onDecide,
  onClose,
  waiting,
  children,
}: FocusReviewProps) {
  const [index, setIndex] = useState(0);
  const [asking, setAsking] = useState<AskFor | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const shownAt = useRef(0);
  const post = posts[index] as ReviewPost | undefined;
  const answered = posts.length - countStatus(posts).pending;

  const move = (to: number) => {
    setAsking(null);
    setIndex(Math.max(0, Math.min(posts.length, to)));
  };

  const decide = (
    target: ReviewPost,
    status: ReviewStatus,
    comment: string,
  ) => {
    onDecide(target, status, comment);
    if (status === "pending") setAsking(null);
    else move(index + 1);
  };

  // showModal keeps the focus in here and makes the page behind it unreachable.
  // Closing before React removes the dialog gives the focus back to the button
  // that opened it, which needs a layout effect.
  useLayoutEffect(() => {
    const view = dialog.current;
    view?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      view?.close();
      document.body.style.overflow = "";
    };
  }, []);

  // The Back button of a phone closes this view instead of leaving the page.
  const close = useEffectEvent(onClose);
  useEffect(() => {
    if (!window.history.state?.oneByOne)
      window.history.pushState({ ...window.history.state, oneByOne: true }, "");
    const back = () => close();
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  const leave = () => window.history.back();

  // biome-ignore lint/correctness/useExhaustiveDependencies: every post starts at its top
  useEffect(() => {
    dialog.current?.scrollTo(0, 0);
    shownAt.current = performance.now();
  }, [index]);

  // Load the next post's pictures while the owner looks at this one.
  useEffect(() => {
    for (const media of posts[index + 1]?.media ?? []) {
      new Image().src = mediaURL(
        media.kind === "video" ? (media.poster ?? "") : media.hash,
      );
    }
  }, [index, posts]);

  const keys: Record<string, () => void> = {};
  if (!asking) {
    keys.arrowleft = () => move(index - 1);
    keys.arrowright = () => move(index + 1);
  }
  if (post?.status === "pending" && !asking) {
    keys.a = () => {
      if (performance.now() - shownAt.current < DOUBLE_TAP_MS) return;
      if (hasQuestion(post)) setAsking("approved");
      else decide(post, "approved", "");
    };
    keys.c = () => setAsking("changes");
    keys.d = () => setAsking("denied");
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // In a video that has the focus, the arrows go back and forward in time.
      if (
        event.target instanceof HTMLVideoElement &&
        event.key.startsWith("Arrow")
      )
        return;
      const action = keys[event.key.toLowerCase()];
      if (
        !action ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      event.preventDefault(); // or the letter lands in the note box that opens
      action();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <dialog
      ref={dialog}
      aria-label="Check posts one by one"
      data-covers-page=""
      onCancel={(event) => {
        event.preventDefault();
        if (asking) setAsking(null);
        else leave();
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none flex-col overflow-y-auto bg-transparent text-ink backdrop:bg-transparent open:visible open:flex"
    >
      <div className="sticky top-0 z-10 border-b border-border bg-bg-000/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-1 px-2">
          <button
            type="button"
            aria-label="Close"
            onClick={leave}
            className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-bg-200"
          >
            <X className="h-5 w-5" />
          </button>
          <p className="flex-1 text-center text-sm font-semibold tabular-nums">
            {post ? `${index + 1} of ${posts.length}` : "Finished"}
            {post && (
              <span className="ml-3 hidden text-xs font-normal text-ink-muted lg:inline">
                Keys: A approve, C change, D deny, ← →
              </span>
            )}
          </p>
          <button
            type="button"
            aria-label="Previous post"
            disabled={index === 0}
            onClick={() => move(index - 1)}
            className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-bg-200 disabled:opacity-30"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next post"
            disabled={!post}
            onClick={() => move(index + 1)}
            className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-bg-200 disabled:opacity-30"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
        <div className="h-1 bg-bg-200">
          <div
            className="h-full bg-emerald-500 transition-[width]"
            style={{
              width: `${(answered / Math.max(posts.length, 1)) * 100}%`,
            }}
          />
        </div>
      </div>
      {children}
      {post ? (
        <FocusCard
          key={post.id}
          post={post}
          onDecide={decide}
          asking={asking}
          onAsk={setAsking}
        />
      ) : (
        <div className="m-auto flex w-full max-w-md flex-col items-center gap-4 p-4 text-center">
          <div className="flex w-full flex-col items-center gap-4 rounded-2xl border border-border bg-bg-100 p-8 shadow-2xl">
            <PartyPopper className="h-12 w-12 text-accent" aria-hidden="true" />
            <p className="font-heading text-3xl">
              {waiting > 0
                ? "Saving. Keep this page open"
                : answered === posts.length
                  ? "All checked"
                  : `${answered} checked, ${posts.length - answered} skipped`}
            </p>
            <button
              type="button"
              onClick={leave}
              className="h-12 cursor-pointer rounded-xl bg-accent px-6 text-sm font-bold text-ink-inverse transition-colors hover:bg-accent-hover"
            >
              Back to the plan
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
