import { afterEach, describe, expect, it, vi } from "vitest";
import { tokenThresholds } from "@/component/ClaudeUsage/UsageHeatmap";
import {
  formatCount,
  getUsageSummary,
  modelName,
  summarizeUsage,
  type UsageStats,
} from "@/lib/claudeUsage";

const tokens = (n: number) => ({
  inputTokens: n,
  outputTokens: n,
  cacheReadInputTokens: n,
  cacheCreationInputTokens: n,
});

const STATS: UsageStats = {
  updatedAt: "2026-12-09T18:00:00+00:00",
  firstSessionDate: "2026-08-27T07:07:15.827Z",
  totals: { tokens: 44, sessions: 3, messages: 30 },
  models: {
    "claude-haiku-4-5-20251001": tokens(1),
    "claude-opus-5-5": tokens(10),
  },
  daily: [
    {
      date: "2026-12-08",
      messages: 0,
      sessions: 0,
      toolCalls: 0,
      tokensByModel: {},
    },
    {
      date: "2026-12-09",
      messages: 30,
      sessions: 3,
      toolCalls: 7,
      tokensByModel: { "claude-opus-5-5": 40, "claude-haiku-4-5-20251001": 4 },
    },
  ],
};

describe("modelName", () => {
  it("turns model ids into display names", () => {
    expect(modelName("claude-opus-5-5")).toBe("Opus 5.5");
    expect(modelName("claude-haiku-4-5-20251001")).toBe("Haiku 4.5");
    expect(modelName("claude-sonnet-5")).toBe("Sonnet 5");
  });
});

describe("summarizeUsage", () => {
  const s = summarizeUsage(STATS);

  it("ranks models by total tokens", () => {
    expect(s.models.map((m) => m.name)).toEqual(["Opus 5.5", "Haiku 4.5"]);
    expect(s.models[0].total).toBe(40);
  });

  it("sums totals across models and days", () => {
    expect(s.totalTokens).toBe(44);
    expect(s.outputTokens).toBe(11);
    expect(s.days.map((d) => d.tokens)).toEqual([0, 44]);
  });
});

describe("getUsageSummary", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("reads the stored total from the backend", async () => {
    const fetchMock = vi.fn(async (_url: string) =>
      Response.json({ status: 200, data: STATS }),
    );
    vi.stubGlobal("fetch", fetchMock);
    expect((await getUsageSummary())?.totalTokens).toBe(44);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/claude\/usage$/);
  });

  it("throws on the live site so the last good page stays", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 503 })),
    );
    await expect(getUsageSummary()).rejects.toThrow("503");
  });
});

describe("tokenThresholds", () => {
  it("splits active days into quartiles and ignores idle days", () => {
    expect(tokenThresholds([0, 10, 20, 30, 40, 50])).toEqual([20, 30, 40]);
    expect(tokenThresholds([0, 0])).toEqual([]);
  });
});

describe("formatting", () => {
  it("abbreviates large counts", () => {
    expect(formatCount(107_930_679_529)).toBe("107.9B");
    expect(formatCount(642_075)).toBe("642.1K");
    expect(formatCount(46)).toBe("46");
  });
});
