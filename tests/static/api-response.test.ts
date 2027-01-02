import { describe, expect, it } from "vitest";
import {
  api,
  canRetryRequest,
  getRetryAfterMs,
  stripCitationMarkers,
} from "@/static/api/api.response";

describe("API retry policy", () => {
  it("retries idempotent requests within the deadline", () => {
    expect(
      canRetryRequest({
        method: "get",
        status: 503,
        retryCount: 0,
        startedAt: 1_000,
        now: 2_000,
      }),
    ).toBe(true);
  });

  it("does not retry mutations or expired requests", () => {
    expect(
      canRetryRequest({
        method: "post",
        status: 503,
        retryCount: 0,
        startedAt: 1_000,
        now: 2_000,
      }),
    ).toBe(false);
    expect(
      canRetryRequest({
        method: "get",
        status: 503,
        retryCount: 0,
        startedAt: 1_000,
        now: 9_000,
      }),
    ).toBe(false);
  });

  it("parses Retry-After seconds", () => {
    expect(getRetryAfterMs("3")).toBe(3_000);
  });
});

describe("citation markers in API text", () => {
  const body =
    '{"description":"Mentored juniors. :contentReference[oaicite:2]{index=2}"}';

  it("are removed and the JSON still parses", () => {
    expect(JSON.parse(stripCitationMarkers(body) as string)).toEqual({
      description: "Mentored juniors.",
    });
  });

  it("are removed from what the client returns", async () => {
    const response = await api.get("/experiences", {
      adapter: async (config) => ({
        data: body,
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      }),
    });
    expect(response.data).toEqual({ description: "Mentored juniors." });
  });
});
