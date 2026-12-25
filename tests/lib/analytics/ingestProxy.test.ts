import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ingestDestination,
  ingestRequestHeaders,
  MAX_BODY_BYTES,
  proxyIngest,
} from "@/lib/analytics/ingestProxy";

const SITE = "https://mishrashardendu22.dev";
const KEY = "phc_x";
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", KEY);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const get = (path: string) => new Request(`${SITE}${path}`);
const post = (body: BodyInit = "{}", headers: Record<string, string> = {}) =>
  new Request(`${SITE}/ingest/e/?ver=1`, {
    method: "POST",
    body,
    headers: {
      cookie: "review_session=jwt",
      "content-type": "text/plain",
      ...headers,
    },
    duplex: "half",
  } as RequestInit);

describe("ingestDestination", () => {
  const to = (method: string, path: string) =>
    ingestDestination(method, `${SITE}${path}`, KEY)?.url ?? null;

  it.each([
    ["POST", "/ingest/e/?ver=1", "https://us.i.posthog.com/e/?ver=1"],
    ["POST", "/ingest/e?ver=1", "https://us.i.posthog.com/e/?ver=1"],
    ["POST", "/ingest/i/v0/e/", "https://us.i.posthog.com/i/v0/e/"],
    [
      "GET",
      "/ingest/static/1.460.0/web-vitals.js",
      "https://us-assets.i.posthog.com/static/1.460.0/web-vitals.js",
    ],
    [
      "GET",
      "/ingest/array/phc_x/config",
      "https://us-assets.i.posthog.com/array/phc_x/config",
    ],
  ])("passes posthog-js' %s %s", (method, path, url) => {
    expect(to(method, path)).toBe(url);
  });

  it.each([
    ["GET", "/ingest/"],
    ["GET", "/ingest/e/"],
    ["DELETE", "/ingest/e/"],
    // Session replay and feature flags are off on this site.
    ["POST", "/ingest/s/"],
    ["POST", "/ingest/flags/"],
    ["POST", "/ingest/static/array.js"],
    // Another PostHog customer's project.
    ["GET", "/ingest/array/phc_other/config"],
    ["GET", "/ingest/static/x/evil.js"],
    ["GET", "/ingest/static/page.html"],
    ["GET", "/ingest/static/%2e%2e/page.js"],
  ])("refuses %s %s", (method, path) => {
    expect(to(method, path)).toBeNull();
  });
});

describe("ingestRequestHeaders", () => {
  it("forwards no cookie, credential or page address", () => {
    const headers = ingestRequestHeaders(
      new Headers({
        cookie: "review_session=jwt; ph_phc_x_posthog=%7B%7D",
        authorization: "Bearer x",
        referer: `${SITE}/review`,
        "content-type": "text/plain",
        "user-agent": "Browser/1",
        "x-forwarded-for": "203.0.113.7",
      }),
    );
    expect(Object.fromEntries(headers)).toEqual({
      "content-type": "text/plain",
      "user-agent": "Browser/1",
      "x-forwarded-for": "203.0.113.7",
    });
  });
});

describe("proxyIngest", () => {
  it("is a 404 without a key, and for what posthog-js does not ask", async () => {
    expect((await proxyIngest(get("/ingest/any/page"))).status).toBe(404);
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    expect((await proxyIngest(post())).status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the body on without the cookie and drops Set-Cookie", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ status: 1 }, { headers: { "set-cookie": "ph=1" } }),
    );
    const response = await proxyIngest(post('{"event":"x"}'));

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("https://us.i.posthog.com/e/?ver=1");
    expect(new TextDecoder().decode(init?.body as Uint8Array)).toBe(
      '{"event":"x"}',
    );
    expect(Object.fromEntries(new Headers(init?.headers))).toEqual({
      "content-type": "text/plain",
    });
    expect(await response.json()).toEqual({ status: 1 });
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("serves a script as a script, inert when opened as a page", async () => {
    fetchMock.mockResolvedValue(
      new Response("var x = 1;", {
        headers: {
          "content-type": "application/octet-stream",
          "cache-control": "public, max-age=14400",
        },
      }),
    );
    const response = await proxyIngest(
      get("/ingest/static/1.460.0/web-vitals.js"),
    );
    expect(response.headers.get("content-type")).toMatch(/^text\/javascript/);
    expect(response.headers.get("cache-control")).toBe("public, max-age=14400");
    expect(response.headers.get("content-security-policy")).toContain(
      "sandbox",
    );
    expect(await response.text()).toBe("var x = 1;");
  });

  it.each([
    [200, 502],
    [403, 403],
    [503, 503],
  ])("drops an HTML answer (%i becomes %i)", async (status, answered) => {
    fetchMock.mockResolvedValue(
      new Response("<script>alert(1)</script>", {
        status,
        headers: { "content-type": "text/html" },
      }),
    );
    const response = await proxyIngest(post());
    expect(response.status).toBe(answered);
    expect(await response.text()).toBe("");
  });

  it("answers 502 when PostHog does not", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    expect((await proxyIngest(post())).status).toBe(502);
  });

  it("answers 413 to a body over the cap, declared or not", async () => {
    const declared = post("x", {
      "content-length": String(MAX_BODY_BYTES + 1),
    });
    expect((await proxyIngest(declared)).status).toBe(413);

    let left = MAX_BODY_BYTES / 65536 + 1;
    const stream = new ReadableStream({
      pull(controller) {
        if (left-- > 0) controller.enqueue(new Uint8Array(65536));
        else controller.close();
      },
    });
    expect((await proxyIngest(post(stream))).status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
