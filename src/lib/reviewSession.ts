import { cookies } from "next/headers";
import { BackendURL } from "@/static/domains";

export const REVIEW_COOKIE = "review_session";

/** Drafts must never be kept by a browser or a CDN. */
const PRIVATE = { "Cache-Control": "private, no-store" };

export const reply = (status: number, message: string) =>
  Response.json({ message }, { status, headers: PRIVATE });

/** Seconds until the login token expires, or 0 when it is not a usable token. */
export function tokenLifetime(token: unknown, now = Date.now()): number {
  if (typeof token !== "string" || token.length > 2000) return 0;
  try {
    const claims = JSON.parse(
      Buffer.from(token.split(".")[1] ?? "", "base64url").toString(),
    );
    return Math.max(0, Math.floor(Number(claims.exp) - now / 1000)) || 0;
  } catch {
    return 0;
  }
}

const callAPI = (path: string, token: string, init: RequestInit = {}) =>
  fetch(`${BackendURL}/api/${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    // The free server sleeps when nobody uses it and needs up to a minute to wake.
    signal: AbortSignal.timeout(90_000),
  });

/** Only the API can tell whether a token is real, because only it has the key. */
export const isOwner = (token: string) =>
  callAPI("admin/auth", token).then(
    (response) => response.ok,
    () => false,
  );

/** Sends a request to the review API as the signed-in owner. The API checks the token. */
export async function asOwner(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const jar = await cookies();
  const token = jar.get(REVIEW_COOKIE)?.value;
  if (!token) return reply(401, "Sign in first");
  try {
    const response = await callAPI(`review/${path}`, token, init);
    if (response.status === 401) jar.delete(REVIEW_COOKIE);
    return new Response(response.body, {
      status: response.status,
      headers: {
        ...PRIVATE,
        "Content-Type":
          response.headers.get("Content-Type") ?? "application/json",
      },
    });
  } catch {
    return reply(502, "The server did not answer");
  }
}
