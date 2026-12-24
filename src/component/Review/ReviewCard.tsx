import {
  ImageOff,
  MessageCircleQuestion,
  PencilLine,
  RefreshCw,
} from "lucide-react";
import { useState } from "react";
import { isNewVersion, shortDay } from "@/lib/reviewPosts";
import type { ReviewPost, ReviewStatus } from "@/types/review";
import DecisionBar, { type AskFor } from "./DecisionBar";
import PostPreview from "./PostPreview";

/** What the owner should know before answering. Short, and only when it matters. */
function Notes({ post }: { post: ReviewPost }) {
  const [all, setAll] = useState(false);
  const questions = [...post.questions, post.needs].filter(Boolean);
  const long = questions.join("").length > 220;
  return (
    <div className="space-y-2 text-sm empty:hidden">
      {isNewVersion(post) && (
        <p className="flex gap-2 rounded-lg border border-sky-400/40 bg-sky-400/10 px-3 py-2">
          <RefreshCw
            className="mt-0.5 h-4 w-4 shrink-0 text-sky-300"
            aria-hidden="true"
          />
          <span>
            <strong>New version.</strong>{" "}
            {post.decision?.status === "approved"
              ? "You approved the old one. It changed after that."
              : post.decision?.comment &&
                `You said: “${post.decision.comment}”`}
          </span>
        </p>
      )}
      {post.unfinished && (
        <p className="flex gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2">
          <PencilLine
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
            aria-hidden="true"
          />
          <span>
            <strong>Not finished yet.</strong> {post.unfinished} You will be
            asked again when it is done.
          </span>
        </p>
      )}
      {post.media_state === "missing" && (
        <p className="flex gap-2 rounded-lg border border-border-strong px-3 py-2 text-ink-muted">
          <ImageOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>The picture is not made yet.</span>
        </p>
      )}
      {post.media_state === "storyboard" && (
        <p className="flex gap-2 rounded-lg border border-border-strong px-3 py-2 text-ink-muted">
          <ImageOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>The video is not made yet. These are its scenes.</span>
        </p>
      )}
      {questions.length > 0 && (
        <div className="flex gap-2 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2">
          <MessageCircleQuestion
            className="mt-0.5 h-4 w-4 shrink-0 text-accent"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="font-semibold">
              Question for you. You can answer when you approve.
            </p>
            <div
              className={`break-words ${long && !all ? "line-clamp-3" : ""}`}
            >
              {questions.map((text) => (
                <p key={text}>{text}</p>
              ))}
            </div>
            {long && (
              <button
                type="button"
                onClick={() => setAll(!all)}
                className="mt-1 font-medium text-accent"
              >
                {all ? "Show less" : "Read all"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Text that goes with the post but not into it, such as a first reply. */
function Extras({ post }: { post: ReviewPost }) {
  return (
    <div className="space-y-2 text-sm empty:hidden">
      {post.extra.map((item) => (
        <details
          key={item.label}
          className="rounded-lg border border-border px-3 py-2"
        >
          <summary className="cursor-pointer text-ink-muted">
            {item.label}
          </summary>
          <p className="mt-2 whitespace-pre-wrap break-words">{item.text}</p>
        </details>
      ))}
    </div>
  );
}

const DOT: Record<ReviewStatus, string> = {
  pending: "bg-neutral-500",
  approved: "bg-emerald-400",
  changes: "bg-amber-400",
  denied: "bg-red-400",
};

interface ReviewCardProps {
  post: ReviewPost;
  onDecide: (post: ReviewPost, status: ReviewStatus, comment: string) => void;
}

export function PostHeading({ post }: { post: ReviewPost }) {
  return (
    <div className="min-w-0">
      <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
        <span
          className={`h-2 w-2 rounded-full ${DOT[post.status]}`}
          aria-hidden="true"
        />
        <span className="font-semibold text-accent">{post.platform}</span>
        <span>{post.format}</span>
        <span>{post.date ? shortDay(post.date) : "no day yet"}</span>
        <span>{post.id}</span>
      </p>
      <h3 className="font-sans! mt-0.5 text-base! font-semibold leading-snug">
        {post.title}
      </h3>
    </div>
  );
}

/** One post in the week view. */
export function ReviewCard({ post, onDecide }: ReviewCardProps) {
  const [asking, setAsking] = useState<AskFor | null>(null);
  return (
    <section
      className="flex min-w-0 flex-col gap-3"
      aria-label={`${post.platform}: ${post.title}`}
    >
      <PostHeading post={post} />
      <Notes post={post} />
      <PostPreview key={post.revision} post={post} />
      <Extras post={post} />
      <DecisionBar
        post={post}
        asking={asking}
        onAsk={setAsking}
        onDecide={(status, comment) => {
          setAsking(null);
          onDecide(post, status, comment);
        }}
      />
    </section>
  );
}

interface FocusCardProps extends ReviewCardProps {
  asking: AskFor | null;
  onAsk: (kind: AskFor | null) => void;
}

/** The same post alone on the screen, with the whole text open. */
export function FocusCard({ post, onDecide, asking, onAsk }: FocusCardProps) {
  return (
    <>
      <div className="mx-auto w-full max-w-md flex-1 space-y-3 px-4 pb-6 pt-4 has-[[data-wide]]:max-w-2xl">
        <PostHeading post={post} />
        <Notes post={post} />
        <div data-wide={post.platform === "Blog" ? "" : undefined}>
          <PostPreview post={post} expanded={post.platform !== "Blog"} />
        </div>
        <Extras post={post} />
      </div>
      <div className="sticky bottom-0 border-t border-border bg-bg-000/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto max-w-md">
          <DecisionBar
            post={post}
            big
            asking={asking}
            onAsk={onAsk}
            onDecide={(status, comment) => onDecide(post, status, comment)}
          />
        </div>
      </div>
    </>
  );
}
