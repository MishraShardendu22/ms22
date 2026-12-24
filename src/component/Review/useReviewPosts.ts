import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as api from "@/lib/reviewClient";
import type { ReviewPost, ReviewStatus } from "@/types/review";

interface Answer {
  id: string;
  status: ReviewStatus;
  comment: string;
  revision: string;
}

/** Answers wait here until the server has them, also when the tab closes or the login ends. */
const UNSENT = "review-unsent";
const TRIES = 4;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const codeOf = (error: unknown) =>
  error instanceof api.ReviewError ? error.status : 0;
const keyOf = (id: string, answer: { status: string; comment: string }) =>
  `${id}|${answer.status}|${answer.comment}`;
const quote = (comment: string) =>
  comment && ` Your words were: “${comment.replace(/[.\s]+$/, "")}”.`;

function readUnsent(): Answer[] {
  try {
    return JSON.parse(localStorage.getItem(UNSENT) ?? "[]");
  } catch {
    return [];
  }
}

/** The free server sleeps when nobody uses it, so the first call can fail. */
async function loadPosts(): Promise<ReviewPost[]> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await api.getPosts();
    } catch (error) {
      const code = codeOf(error);
      if (attempt >= 3 || (code && code < 500)) throw error;
      await wait(3000);
    }
  }
}

/**
 * The posts, and the owner's answers on their way to the server. An answer shows
 * at once. Answers are sent one after the other, so the last one always wins.
 */
export function useReviewPosts(onSignedOut: () => void) {
  const [server, setServer] = useState<ReviewPost[] | null>(null);
  const [unsent, setUnsent] = useState<Answer[]>([]);
  const [failed, setFailed] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [notice, setNotice] = useState("");

  const known = useRef<ReviewPost[]>([]);
  const queue = useRef<Answer[]>([]);
  const sending = useRef(false);
  const sent = useRef(new Set<string>());

  const keep = useCallback((posts: ReviewPost[]) => {
    known.current = posts;
    setServer(posts);
  }, []);

  const publish = useCallback(() => {
    localStorage.setItem(UNSENT, JSON.stringify(queue.current));
    setUnsent([...queue.current]);
  }, []);

  /** Sends one answer. False means: not saved, and it stays in the queue. */
  const send = useCallback(
    async (answer: Answer): Promise<boolean> => {
      for (let attempt = 1; attempt <= TRIES; attempt++) {
        const post = known.current.find((item) => item.id === answer.id);
        if (!post) return true;
        let comment = answer.comment;
        if (post.revision !== answer.revision) {
          // A yes belongs to the version that was on screen. A request or a no still counts.
          if (answer.status === "approved" || answer.status === "pending") {
            setNotice(
              `“${post.title}” was updated meanwhile. Look at the new version.${quote(comment)}`,
            );
            return true;
          }
          comment = `${comment} (about the version before)`.trim();
        }
        sent.current.add(keyOf(post.id, { status: answer.status, comment }));
        try {
          const decision = await api.decide(post, answer.status, comment);
          keep(
            known.current.map((item) =>
              item.id === post.id
                ? { ...item, status: decision.status, decision }
                : item,
            ),
          );
          return true;
        } catch (error) {
          let code = codeOf(error);
          if (code === 409) {
            try {
              keep(await loadPosts());
              const now = known.current.find((item) => item.id === post.id);
              const saved = now?.decision;
              if (now?.revision === post.revision && saved) {
                if (
                  keyOf(post.id, saved) ===
                  keyOf(post.id, { status: answer.status, comment })
                )
                  return true; // the first try did arrive, only its reply was lost
                if (!sent.current.has(keyOf(post.id, saved))) {
                  setNotice(
                    `You already answered “${post.title}” in another window. That answer stays.${quote(answer.comment)}`,
                  );
                  return true;
                }
              }
              continue;
            } catch (problem) {
              code = codeOf(problem);
            }
          }
          if (code === 401) {
            onSignedOut();
            return false;
          }
          if (code === 400 || code === 404) {
            setNotice(
              `“${post.title}” could not be saved.${quote(answer.comment)}`,
            );
            return true;
          }
          if (attempt < TRIES) await wait(attempt * 2000);
        }
      }
      setStuck(true);
      return false;
    },
    [keep, onSignedOut],
  );

  const flush = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    setStuck(false);
    while (queue.current.length > 0) {
      const answer = queue.current[0];
      if (!(await send(answer))) break;
      queue.current = queue.current.filter((item) => item !== answer);
      publish();
    }
    sending.current = false;
  }, [publish, send]);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      keep(await loadPosts());
      queue.current = readUnsent();
      publish();
      flush();
    } catch (error) {
      if (codeOf(error) === 401) onSignedOut();
      else setFailed(true);
    }
  }, [flush, keep, onSignedOut, publish]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (unsent.length === 0) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsent.length]);

  const decide = useCallback(
    (post: ReviewPost, status: ReviewStatus, comment: string) => {
      const { id, revision } = post;
      // An answer that has not left yet is replaced. One that is on its way is followed by the new one.
      queue.current = queue.current.filter(
        (item, index) => item.id !== id || (index === 0 && sending.current),
      );
      queue.current.push({ id, status, comment, revision });
      publish();
      flush();
    },
    [flush, publish],
  );

  const posts = useMemo(
    () =>
      server?.map((post) => {
        const answer = unsent.findLast((item) => item.id === post.id);
        if (!answer) return post;
        const { status, comment } = answer;
        const decision = {
          status,
          comment,
          revision: post.revision,
          decided_at: "",
        };
        return { ...post, status, decision };
      }) ?? null,
    [server, unsent],
  );

  return {
    posts,
    failed,
    load,
    decide,
    waiting: unsent.length,
    stuck,
    retry: flush,
    notice,
    setNotice,
  };
}
