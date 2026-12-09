import { describe, expect, it } from "vitest";
import {
  fillMissingDays,
  formatCount,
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
  totals: { sessions: 3, messages: 30 },
  longestSession: { startedAt: "", durationMs: 0, messages: 0 },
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
    expect(s.toolCalls).toBe(7);
    expect(s.days.map((d) => d.tokens)).toEqual([0, 44]);
  });

  it("counts only days with messages as active", () => {
    expect(s.activeDays).toBe(1);
  });
});

describe("fillMissingDays", () => {
  it("adds zero days between active days", () => {
    const day = (date: string) => ({
      date,
      tokens: 1,
      messages: 1,
      toolCalls: 1,
    });
    const filled = fillMissingDays([day("2026-12-01"), day("2026-11-29")]);
    expect(filled.map((d) => [d.date, d.tokens])).toEqual([
      ["2026-11-29", 1],
      ["2026-11-30", 0],
      ["2026-12-01", 1],
    ]);
  });
});

describe("formatting", () => {
  it("abbreviates large counts", () => {
    expect(formatCount(107_930_679_529)).toBe("107.9B");
    expect(formatCount(642_075)).toBe("642.1K");
    expect(formatCount(46)).toBe("46");
  });
});
