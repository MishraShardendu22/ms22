/**
 * Claude Code usage, read from the public claude-code-usage-stats repository.
 * A nightly job on my machine exports Claude Code's local stats there.
 */

export const USAGE_REPO = "MishraShardendu22/claude-code-usage-stats";
export const USAGE_REPO_URL = `https://github.com/${USAGE_REPO}`;
const REVALIDATE_SECONDS = 3600;

export interface ModelTokens {
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
}

export interface UsageDay {
  date: string;
  messages: number;
  sessions: number;
  toolCalls: number;
  tokensByModel: Record<string, number>;
}

export interface UsageStats {
  updatedAt: string;
  firstSessionDate: string;
  totals: { sessions: number; messages: number };
  longestSession: { startedAt: string; durationMs: number; messages: number };
  models: Record<string, ModelTokens>;
  daily: UsageDay[];
}

export interface ModelRow extends ModelTokens {
  id: string;
  name: string;
  total: number;
}

export interface DailyPoint {
  date: string;
  tokens: number;
  messages: number;
  toolCalls: number;
}

export interface UsageSummary {
  stats: UsageStats;
  models: ModelRow[];
  days: DailyPoint[];
  totalTokens: number;
  outputTokens: number;
  toolCalls: number;
  activeDays: number;
}

/** "claude-opus-5-5" -> "Opus 5.5", "claude-haiku-4-5-20251001" -> "Haiku 4.5" */
export function modelName(id: string): string {
  const parts = id
    .replace(/^claude-/, "")
    .replace(/-\d{8}$/, "")
    .split("-");
  const words = parts.filter((p) => !/^\d+$/.test(p));
  const version = parts.filter((p) => /^\d+$/.test(p)).join(".");
  const name = words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
  return version ? `${name} ${version}` : name;
}

export function modelTotal(t: ModelTokens): number {
  return (
    t.inputTokens +
    t.outputTokens +
    t.cacheReadInputTokens +
    t.cacheCreationInputTokens
  );
}

/** Idle days are absent from the export; add them as zeros so the chart's x-axis is real time. */
export function fillMissingDays(days: DailyPoint[]): DailyPoint[] {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const filled: DailyPoint[] = [];
  for (const day of sorted) {
    const prev = filled.at(-1);
    if (prev) {
      const cursor = new Date(`${prev.date}T00:00:00Z`);
      for (;;) {
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        const date = cursor.toISOString().slice(0, 10);
        if (date >= day.date) break;
        filled.push({ date, tokens: 0, messages: 0, toolCalls: 0 });
      }
    }
    filled.push(day);
  }
  return filled;
}

export function summarizeUsage(stats: UsageStats): UsageSummary {
  const models = Object.entries(stats.models)
    .map(([id, t]) => ({ id, name: modelName(id), ...t, total: modelTotal(t) }))
    .sort((a, b) => b.total - a.total);
  const days = fillMissingDays(
    stats.daily.map((d) => ({
      date: d.date,
      tokens: Object.values(d.tokensByModel).reduce((s, n) => s + n, 0),
      messages: d.messages,
      toolCalls: d.toolCalls,
    })),
  );
  return {
    stats,
    models,
    days,
    totalTokens: models.reduce((s, m) => s + m.total, 0),
    outputTokens: models.reduce((s, m) => s + m.outputTokens, 0),
    toolCalls: days.reduce((s, d) => s + d.toolCalls, 0),
    activeDays: days.filter((d) => d.messages > 0).length,
  };
}

/** 107930679529 -> "107.9B" */
export function formatCount(n: number): string {
  const units: [number, string][] = [
    [1e12, "T"],
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ];
  for (const [size, suffix] of units) {
    if (n >= size) return `${(n / size).toFixed(1)}${suffix}`;
  }
  return String(Math.round(n));
}

export async function getUsageSummary(): Promise<UsageSummary | null> {
  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github.raw+json",
      "User-Agent": "MishraShardendu22-Portfolio",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    const token = process.env.GITHUB_TOKEN;
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(
      `https://api.github.com/repos/${USAGE_REPO}/contents/stats.json?ref=main`,
      { headers, next: { revalidate: REVALIDATE_SECONDS } },
    );
    if (!res.ok) throw new Error(`GitHub returned ${res.status}`);
    return summarizeUsage((await res.json()) as UsageStats);
  } catch (error) {
    console.error("Error fetching Claude usage stats:", error);
    return null;
  }
}
