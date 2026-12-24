import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, { value: string; options?: object }>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => jar.get(name),
    set: (name: string, value: string, options: object) =>
      jar.set(name, { value, options }),
    delete: (name: string) => jar.delete(name),
  }),
}));

import { PUT } from "@/app/api/review/posts/[id]/decision/route";
import { GET } from "@/app/api/review/posts/route";
import { DELETE, POST } from "@/app/api/review/session/route";
import { REVIEW_COOKIE, tokenLifetime } from "@/lib/reviewSession";
import nextConfig from "../../next.config";

const token = (claims: object) =>
  `head.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.sign`;
const inAnHour = () => Math.floor(Date.now() / 1000) + 3600;
const signIn = (body: unknown) =>
  POST(
    new Request("https://site.example/api/review/session", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );
const decide = (id: string) =>
  PUT(
    new Request("https://site.example/x", { method: "PUT", body: '{"a":1}' }),
    { params: Promise.resolve({ id }) },
  );

const api = vi.fn();
beforeEach(() => {
  jar.clear();
  api.mockReset();
  vi.stubGlobal("fetch", api);
});
afterEach(() => vi.unstubAllGlobals());

describe("review session", () => {
  it("asks the API whether the token is real before it is kept", async () => {
    const forged = token({ exp: inAnHour() });
    api.mockResolvedValueOnce(new Response("{}", { status: 401 }));
    expect((await signIn({ token: forged })).status).toBe(400);
    api.mockRejectedValueOnce(new Error("down"));
    expect((await signIn({ token: forged })).status).toBe(400);
    expect(api.mock.calls[0][0]).toMatch(/\/api\/admin\/auth$/);
    expect(jar.size).toBe(0);
  });

  it("keeps the login where scripts cannot read it, until the token expires", async () => {
    api.mockResolvedValue(new Response("{}"));
    const good = token({ exp: inAnHour() });
    expect((await signIn({ token: good })).status).toBe(200);
    const cookie = jar.get(REVIEW_COOKIE);
    expect(cookie?.value).toBe(good);
    expect(cookie?.options).toMatchObject({ httpOnly: true, sameSite: "lax" });
    await DELETE();
    expect(jar.size).toBe(0);
  });

  it("refuses anything that is not a live token", async () => {
    for (const bad of [
      undefined,
      "",
      "a.b.c",
      token({}),
      token({ exp: 1 }),
      token({ exp: "x" }),
      { exp: inAnHour() },
    ]) {
      expect((await signIn({ token: bad })).status).toBe(400);
    }
    expect(jar.size).toBe(0);
    expect(tokenLifetime(token({ exp: 100 }), 40_000)).toBe(60);
  });
});

describe("review routes", () => {
  it("never reach the API without a login", async () => {
    for (const response of [await GET(), await decide("D1-X")]) {
      expect(response.status).toBe(401);
      expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    }
    expect(api).not.toHaveBeenCalled();
  });

  it("send the login along and never let the answer be stored", async () => {
    jar.set(REVIEW_COOKIE, { value: "secret" });
    api.mockResolvedValue(Response.json({ data: { posts: [] } }));
    const response = await GET();
    expect(await response.json()).toEqual({ data: { posts: [] } });
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const [url, init] = api.mock.calls[0];
    expect(url).toMatch(/\/api\/review\/posts$/);
    expect(init.headers.Authorization).toBe("Bearer secret");
  });

  it("only accept a plain post id", async () => {
    jar.set(REVIEW_COOKIE, { value: "secret" });
    expect((await decide("../sync")).status).toBe(404);
    expect(api).not.toHaveBeenCalled();
    api.mockResolvedValue(Response.json({}));
    await decide("D1-X");
    expect(api.mock.calls[0][0]).toMatch(/\/posts\/D1-X\/decision$/);
  });

  it("forget a login the API refuses, and survive a sleeping server", async () => {
    jar.set(REVIEW_COOKIE, { value: "old" });
    api.mockRejectedValueOnce(new Error("timeout"));
    expect((await GET()).status).toBe(502);
    expect(jar.has(REVIEW_COOKIE)).toBe(true);
    api.mockResolvedValueOnce(Response.json({}, { status: 401 }));
    expect((await GET()).status).toBe(401);
    expect(jar.has(REVIEW_COOKIE)).toBe(false);
  });
});

it("the public cache rule skips the private page", async () => {
  const rules = (await nextConfig.headers?.()) ?? [];
  const open = rules.find((rule) =>
    rule.headers.some((h) => h.value === "public, max-age=3600"),
  );
  const cached = new RegExp(`^${open?.source}$`);
  for (const path of ["/review", "/review/x", "/api/review/posts"])
    expect(cached.test(path)).toBe(false);
  for (const path of ["/", "/gym", "/api/skills/x", "/reviews"])
    expect(cached.test(path)).toBe(true);
});
