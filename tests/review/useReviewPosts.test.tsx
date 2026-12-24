// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useReviewPosts } from "@/component/Review/useReviewPosts";
import type { ReviewDecision, ReviewPost, ReviewStatus } from "@/types/review";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

const api = vi.hoisted(() => {
  class ReviewError extends Error {
    constructor(
      message: string,
      readonly status: number,
    ) {
      super(message);
    }
  }
  return { ReviewError, getPosts: vi.fn(), decide: vi.fn() };
});
vi.mock("@/lib/reviewClient", () => api);

/** A small server with the same rule as the real one: an answer names the one it replaces. */
let post: ReviewPost;
let clock = 0;
const store = (status: ReviewStatus, comment: string): ReviewDecision => {
  const decided_at = `2026-12-24T10:00:0${++clock}Z`;
  const decision = { status, comment, revision: post.revision, decided_at };
  post = { ...post, status, decision };
  return decision;
};
const answer = async (
  seen: ReviewPost,
  status: ReviewStatus,
  comment: string,
) => {
  if (
    seen.revision !== post.revision ||
    (seen.decision?.decided_at ?? "") !== (post.decision?.decided_at ?? "")
  )
    throw new api.ReviewError("changed", 409);
  return store(status, comment);
};

let desk: ReturnType<typeof useReviewPosts>;
const signedOut = vi.fn();
function Desk() {
  desk = useReviewPosts(signedOut);
  return null;
}

const settle = () => act(() => vi.advanceTimersByTimeAsync(60_000));
const decide = (status: ReviewStatus, comment = "") =>
  act(() => {
    const shown = desk.posts?.[0];
    if (shown) desk.decide(shown, status, comment);
  });
const kept = () => JSON.parse(localStorage.getItem("review-unsent") ?? "[]");

describe("saving answers", () => {
  let root: Root;
  const open = async () => {
    root = createRoot(document.createElement("div"));
    await act(async () => root.render(<Desk />));
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    localStorage.clear();
    signedOut.mockClear();
    clock = 0;
    post = {
      id: "one",
      title: "One",
      revision: "r1",
      status: "pending",
    } as ReviewPost;
    api.getPosts.mockReset().mockImplementation(async () => [post]);
    api.decide.mockReset().mockImplementation(answer);
    await open();
  });
  afterEach(() => {
    act(() => root.unmount());
    vi.useRealTimers();
  });

  it("keeps the last answer when the first one is slow", async () => {
    let release = () => {};
    api.decide.mockImplementationOnce(async (...args) => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      return answer(...(args as Parameters<typeof answer>));
    });
    await decide("approved");
    await decide("pending");
    await decide("denied", "not now");
    expect(desk.posts?.[0].status).toBe("denied");
    expect(desk.waiting).toBe(2);

    release();
    await settle();
    expect(post).toMatchObject({
      status: "denied",
      decision: { comment: "not now" },
    });
    expect(desk.waiting).toBe(0);
    expect(kept()).toEqual([]);
  });

  it("understands that an answer was saved although its reply got lost", async () => {
    api.decide.mockImplementationOnce(async (...args) => {
      await answer(...(args as Parameters<typeof answer>));
      throw new Error("connection lost");
    });
    await decide("approved");
    await settle();
    expect(post.status).toBe("approved");
    expect(desk).toMatchObject({ waiting: 0, stuck: false, notice: "" });
  });

  it("keeps the words on this device until the server takes them", async () => {
    api.decide.mockRejectedValue(new api.ReviewError("down", 500));
    await decide("changes", "Fix slide 4");
    await settle();
    expect(desk).toMatchObject({ waiting: 1, stuck: true });

    act(() => root.unmount());
    expect(kept()).toMatchObject([{ id: "one", comment: "Fix slide 4" }]);
    api.decide.mockImplementation(answer);
    await open();
    await settle();
    expect(post).toMatchObject({
      status: "changes",
      decision: { comment: "Fix slide 4" },
    });
    expect(kept()).toEqual([]);
  });

  it("asks for the login again without losing the answer", async () => {
    api.decide.mockRejectedValue(new api.ReviewError("no", 401));
    await decide("denied", "boring");
    await settle();
    expect(signedOut).toHaveBeenCalled();
    expect(kept()).toMatchObject([{ status: "denied", comment: "boring" }]);
  });

  it("does not move a yes to a version that was never on screen", async () => {
    post = { ...post, revision: "r2" };
    await decide("approved", "nice");
    await settle();
    expect(post.status).toBe("pending");
    expect(desk.notice).toContain("Look at the new version");
    expect(desk.notice).toContain("nice");
  });

  it("still delivers a request that was written about the version before", async () => {
    post = { ...post, revision: "r2" };
    await decide("changes", "Shorter");
    await settle();
    expect(post).toMatchObject({
      status: "changes",
      decision: { comment: "Shorter (about the version before)" },
    });
  });

  it("does not replace an answer given in another window", async () => {
    store("changes", "Wrong number");
    await decide("approved");
    await settle();
    expect(post.status).toBe("changes");
    expect(desk.posts?.[0].status).toBe("changes");
    expect(desk.notice).toContain("another window");
  });
});
