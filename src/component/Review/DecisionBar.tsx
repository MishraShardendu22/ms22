import { Check, PencilLine, Undo2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { hasQuestion } from "@/lib/reviewPosts";
import type { ReviewPost, ReviewStatus } from "@/types/review";

export type AskFor = "changes" | "denied" | "approved";

const QUICK: Record<AskFor, string[]> = {
  changes: [
    "Make it shorter",
    "Change the picture",
    "Does not sound like me",
    "A fact is wrong",
  ],
  denied: ["Boring", "Not true", "Too private", "Not my style"],
  approved: ["Yes", "No"],
};

const ASK: Record<AskFor, { title: string; send: string; tone: string }> = {
  changes: {
    title: "What should change?",
    send: "Send this change",
    tone: "bg-amber-400 text-black",
  },
  denied: {
    title: "Why not? (you can leave this empty)",
    send: "Refuse this post",
    tone: "bg-red-500 text-white",
  },
  approved: {
    title: "Your answer to the question (you can leave this empty)",
    send: "Approve this post",
    tone: "bg-emerald-500 text-black",
  },
};

const STATE = {
  approved: { text: "Approved", icon: Check, tone: "text-emerald-400" },
  changes: {
    text: "You asked for a change",
    icon: PencilLine,
    tone: "text-amber-400",
  },
  denied: {
    text: "Refused. It will not be posted",
    icon: X,
    tone: "text-red-400",
  },
};

/** Half-written notes, so closing a box or changing a filter never loses words. */
const drafts = new Map<string, string>();

export const DOUBLE_TAP_MS = 500;

interface DecisionBarProps {
  post: ReviewPost;
  /** Which note box is open. The page owns it, so keyboard keys can open it too. */
  asking: AskFor | null;
  onAsk: (kind: AskFor | null) => void;
  onDecide: (status: ReviewStatus, comment: string) => void;
  big?: boolean;
}

export default function DecisionBar({
  post,
  asking,
  onAsk,
  onDecide,
  big,
}: DecisionBarProps) {
  const [note, setNote] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const shownAt = useRef(0);
  const size = big ? "h-14 text-base" : "h-11 text-sm";

  const draft = `${post.id}:${asking}`;
  const write = (text: string) => {
    drafts.set(draft, text);
    setNote(text);
  };

  useEffect(() => {
    if (!asking) return;
    setNote(drafts.get(draft) ?? "");
    box.current?.focus();
  }, [asking, draft]);

  // The buttons change place after every answer. The second tap of a double tap
  // must not land on a button that was not there for the first one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new post or a new status shows new buttons
  useEffect(() => {
    shownAt.current = performance.now();
  }, [post.id, post.status]);
  const decide = (status: ReviewStatus, comment: string) => {
    if (performance.now() - shownAt.current < DOUBLE_TAP_MS) return;
    drafts.delete(draft);
    onDecide(status, comment);
  };

  if (post.status !== "pending") {
    const state = STATE[post.status];
    return (
      <div className="flex items-center gap-3 rounded-xl border border-border bg-bg-100 px-3 py-2.5">
        <state.icon
          className={`h-5 w-5 shrink-0 ${state.tone}`}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1 text-sm">
          <p className={`font-semibold ${state.tone}`}>{state.text}</p>
          {post.decision?.comment && (
            <p className="break-words text-ink-muted">
              {post.decision.comment}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => decide("pending", "")}
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-ink hover:bg-bg-200"
        >
          <Undo2 className="h-4 w-4" aria-hidden="true" /> Undo
        </button>
      </div>
    );
  }

  if (asking) {
    const change = asking === "changes";
    const send = () => {
      if (!change || note.trim()) decide(asking, note.trim());
    };
    return (
      <div className="space-y-2.5 rounded-xl border border-border bg-bg-100 p-3">
        <label
          htmlFor={`note-${post.id}`}
          className="block text-sm font-semibold"
        >
          {ASK[asking].title}
        </label>
        <div className="flex flex-wrap gap-2">
          {QUICK[asking].map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => {
                write(note.trim() ? `${note.trim()}. ${text}` : text);
                box.current?.focus();
              }}
              className="h-9 cursor-pointer rounded-lg border border-border bg-bg-200 px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-accent/50 hover:text-ink"
            >
              {text}
            </button>
          ))}
        </div>
        <textarea
          id={`note-${post.id}`}
          ref={box}
          value={note}
          maxLength={2000}
          rows={3}
          onChange={(event) => write(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey))
              send();
            if (event.key === "Escape") {
              event.preventDefault(); // closes the note, not the whole view
              onAsk(null);
            }
            event.stopPropagation();
          }}
          className="w-full resize-none rounded-xl border border-border bg-bg-100 px-4 py-3 text-base outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={send}
            disabled={change && !note.trim()}
            className={`h-11 flex-1 rounded-xl text-sm font-bold disabled:opacity-40 ${ASK[asking].tone}`}
          >
            {ASK[asking].send}
          </button>
          <button
            type="button"
            onClick={() => onAsk(null)}
            className="h-11 rounded-xl px-4 text-sm font-medium hover:bg-bg-200"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[1fr_1fr_1.3fr] gap-2">
      <button
        type="button"
        onClick={() => onAsk("denied")}
        className={`${size} flex items-center cursor-pointer justify-center gap-1.5 rounded-xl transition-colors border border-red-500/50 font-semibold text-red-400 hover:bg-red-500/10`}
      >
        <X className="h-5 w-5" aria-hidden="true" /> Deny
      </button>
      <button
        type="button"
        onClick={() => onAsk("changes")}
        className={`${size} flex items-center cursor-pointer justify-center gap-1.5 rounded-xl transition-colors border border-amber-400/50 font-semibold text-amber-400 hover:bg-amber-400/10`}
      >
        <PencilLine className="h-5 w-5" aria-hidden="true" /> Change
      </button>
      <button
        type="button"
        onClick={() =>
          hasQuestion(post) ? onAsk("approved") : decide("approved", "")
        }
        className={`${size} flex items-center cursor-pointer justify-center gap-1.5 rounded-xl transition-colors bg-emerald-500 font-bold text-black hover:bg-emerald-400`}
      >
        <Check className="h-5 w-5" aria-hidden="true" /> Approve
      </button>
    </div>
  );
}
