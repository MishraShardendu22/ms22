import {
  analyticsKey,
  INGEST_PATH,
  POSTHOG_API_HOST,
  POSTHOG_ASSET_HOST,
} from "./config";

/**
 * The same-origin reverse proxy to PostHog, served by src/app/ingest. It has
 * the rules of the Holdfast dashboard's proxy: only the requests posthog-js
 * makes with this site's options (posthog.ts) pass, with an allowlist of
 * headers, so the /review login cookie never leaves this site, and the answer
 * cannot act as a page. Without a PostHog key everything is a 404.
 */

// Never Cookie, Authorization or Referer. fetch sets the length and the
// accepted encodings itself. x-forwarded-for gives the approximate location.
const FORWARDED_HEADERS = [
  "accept",
  "accept-language",
  "content-encoding",
  "content-type",
  "origin",
  "user-agent",
  "x-forwarded-for",
];

// What the answer keeps besides its content type. No Set-Cookie.
const RETURNED_HEADERS = ["cache-control", "expires", "retry-after"];

const POST_PATHS = new Set(["/e/", "/i/v0/e/"]);
// The SDK's extensions: /static/<version>/<name>.js or /static/<name>.js.
const ASSET_PATH = /^\/static\/(?:\d+\.\d+\.\d+\/)?[a-z\d-]+\.js$/;

// If somebody opens an answer as a page, it runs and loads nothing.
const INERT_HEADERS = {
  "content-security-policy":
    "default-src 'none'; frame-ancestors 'none'; sandbox",
  "x-content-type-options": "nosniff",
};

/** Events are a few KiB; there is no session replay on this site. */
export const MAX_BODY_BYTES = 1024 * 1024;
const TIMEOUT_MS = 15_000;

interface Destination {
  url: string;
  kind: "script" | "data";
}

/** Where a request goes at PostHog, or null for one posthog-js does not make. */
export function ingestDestination(
  method: string,
  requestUrl: string,
  key: string,
): Destination | null {
  const { pathname, search } = new URL(requestUrl);
  const path = pathname.slice(INGEST_PATH.length);
  if (method === "POST") {
    // PostHog's paths end in a slash, which the server may have removed.
    const posted = path.endsWith("/") ? path : `${path}/`;
    return POST_PATHS.has(posted)
      ? { url: `${POSTHOG_API_HOST}${posted}${search}`, kind: "data" }
      : null;
  }
  if (method !== "GET") return null;
  if (ASSET_PATH.test(path)) {
    return { url: `${POSTHOG_ASSET_HOST}${path}${search}`, kind: "script" };
  }
  // Only this site's own project: the host has a config for every customer.
  return path === `/array/${key}/config`
    ? { url: `${POSTHOG_ASSET_HOST}${path}${search}`, kind: "data" }
    : null;
}

export function ingestRequestHeaders(incoming: Headers): Headers {
  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = incoming.get(name);
    if (value !== null) headers.set(name, value);
  }
  return headers;
}

function refusal(status: number): Response {
  return new Response(null, {
    status,
    headers: { ...INERT_HEADERS, "cache-control": "no-store" },
  });
}

/** The body, or null when it is larger than MAX_BODY_BYTES. */
async function readBody(
  request: Request,
): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
    return null;
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

/**
 * PostHog's answer as this origin serves it. The content type is set here, so
 * nothing PostHog labels otherwise is ever a page. HTML is never an answer to
 * the SDK, only an error page: its status is kept and its body dropped.
 */
async function relay(
  upstream: Response,
  kind: Destination["kind"],
): Promise<Response> {
  const type = upstream.headers.get("content-type")?.toLowerCase() ?? "";
  if (/html|xml/.test(type)) {
    await upstream.body?.cancel();
    return refusal(upstream.ok ? 502 : upstream.status);
  }
  const headers = new Headers(INERT_HEADERS);
  for (const name of RETURNED_HEADERS) {
    const value = upstream.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  if (!headers.has("cache-control")) headers.set("cache-control", "no-store");
  if (upstream.body) {
    const data = type.startsWith("text/plain")
      ? "text/plain; charset=utf-8"
      : "application/json";
    headers.set(
      "content-type",
      kind === "script" ? "text/javascript; charset=utf-8" : data,
    );
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}

export async function proxyIngest(request: Request): Promise<Response> {
  const key = analyticsKey();
  const destination =
    key && ingestDestination(request.method, request.url, key);
  if (!destination) return refusal(404);

  let body: Uint8Array<ArrayBuffer> | undefined;
  if (request.method === "POST") {
    try {
      const read = await readBody(request);
      if (!read) return refusal(413);
      body = read;
    } catch {
      // The browser left before it had sent the body.
      return refusal(400);
    }
  }

  try {
    const upstream = await fetch(destination.url, {
      method: request.method,
      headers: ingestRequestHeaders(request.headers),
      body,
      // A script may move between versions; an event is never sent elsewhere.
      redirect: request.method === "GET" ? "follow" : "error",
      cache: "no-store",
      signal: AbortSignal.any([
        request.signal,
        AbortSignal.timeout(TIMEOUT_MS),
      ]),
    });
    return await relay(upstream, destination.kind);
  } catch {
    if (!request.signal.aborted) {
      console.error(`[analytics] PostHog did not answer ${destination.kind}`);
    }
    return refusal(502);
  }
}
