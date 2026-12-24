import { BackendURL } from "@/static/domains";
import type { ReviewDecision, ReviewPost, ReviewStatus } from "@/types/review";

export class ReviewError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Opens the draft pictures. It comes with the signed-in list and expires. */
let mediaPass = "";

export const mediaURL = (hash: string) =>
  `${BackendURL}/api/review/media/${hash}${mediaPass && `?t=${mediaPass}`}`;

async function call(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const answer = await response.json().catch(() => null);
  if (!response.ok)
    throw new ReviewError(response.status, answer?.message ?? "");
  return answer;
}

/**
 * The login goes straight to the API, so its limit on wrong tries counts real
 * visitors. The token is then swapped for a cookie that scripts cannot read.
 */
export async function signIn(
  email: string,
  password: string,
  adminPass: string,
) {
  const { token } = await call(`${BackendURL}/api/admin/auth`, "POST", {
    email,
    password,
    admin_pass: adminPass,
  });
  await call("/api/review/session", "POST", { token });
}

export const signOut = () => call("/api/review/session", "DELETE");

export async function getPosts(): Promise<ReviewPost[]> {
  const { data } = await call("/api/review/posts", "GET");
  mediaPass = data.media_token ?? "";
  return data.posts;
}

export async function decide(
  post: ReviewPost,
  status: ReviewStatus,
  comment: string,
): Promise<ReviewDecision> {
  const { data } = await call(
    `/api/review/posts/${encodeURIComponent(post.id)}/decision`,
    "PUT",
    {
      status,
      comment,
      revision: post.revision,
      previous: post.decision?.decided_at ?? "",
    },
  );
  return data;
}
