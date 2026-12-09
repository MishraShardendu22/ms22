import { ExternalLink } from "lucide-react";
import { DailyTokensChart } from "@/component/ClaudeUsage/DailyTokensChart";
import { formatShortDate } from "@/component/Gym";
import { EmptyState } from "@/component/Section";
import {
  formatCount,
  getUsageSummary,
  USAGE_REPO_URL,
} from "@/lib/claudeUsage";

export const revalidate = 3600;

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#161311] border border-[#2f2923] rounded-2xl px-4 py-3">
      <p className="font-mono text-[11px] uppercase tracking-wider text-[#8e8374]">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold text-[#f3ebdd]">{value}</p>
    </div>
  );
}

function SectionTitle({ title, note }: { title: string; note?: string }) {
  return (
    <div className="mb-3 flex flex-col gap-0.5">
      <h2 className="text-lg font-semibold text-[#f3ebdd]">{title}</h2>
      {note && <p className="text-xs text-[#8e8374]">{note}</p>}
    </div>
  );
}

export default async function ClaudeUsagePage() {
  const data = await getUsageSummary();

  return (
    <main className="flex-1 min-h-screen bg-transparent relative">
      <div className="container mx-auto px-4 py-6 relative z-10 max-w-7xl space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#d9a55b]">
              AI pair programming
            </p>
            <h1 className="mt-1 text-3xl font-semibold text-[#f3ebdd]">
              Claude Code Usage
            </h1>
            <p className="mt-1 text-sm text-[#8e8374]">
              Exported every night from Claude Code on my machine.
              {data?.stats.updatedAt &&
                ` Last updated ${formatShortDate(data.stats.updatedAt.slice(0, 10))}.`}
            </p>
          </div>
          <a
            href={USAGE_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#2f2923] px-3 py-1.5 font-mono text-xs text-[#8e8374] hover:text-[#f3ebdd] hover:border-[#d9a55b]/50 transition-colors"
          >
            Source data{" "}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </header>

        {!data ? (
          <EmptyState
            title="Usage data unavailable"
            description="The usage stats could not be loaded right now. Try again shortly."
            theme="violet"
          />
        ) : (
          <>
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatTile
                label="Total tokens"
                value={formatCount(data.totalTokens)}
              />
              <StatTile
                label="Output tokens"
                value={formatCount(data.outputTokens)}
              />
              <StatTile
                label="Sessions"
                value={formatCount(data.stats.totals.sessions)}
              />
              <StatTile
                label="Messages"
                value={formatCount(data.stats.totals.messages)}
              />
              <StatTile
                label="Tool calls"
                value={formatCount(data.toolCalls)}
              />
              <StatTile label="Active days" value={String(data.activeDays)} />
              <StatTile
                label="Models used"
                value={String(data.models.length)}
              />
              <StatTile
                label="Using since"
                value={
                  data.stats.firstSessionDate
                    ? formatShortDate(data.stats.firstSessionDate.slice(0, 10))
                    : "–"
                }
              />
            </section>

            <section className="bg-[#161311] border border-[#2f2923] rounded-2xl p-4">
              <SectionTitle
                title="Tokens per day"
                note="All models, cache reads included. Hover a day for its messages and tool calls."
              />
              <DailyTokensChart days={data.days} />
            </section>

            <section className="bg-[#161311] border border-[#2f2923] rounded-2xl p-4 overflow-x-auto">
              <SectionTitle
                title="Tokens by model"
                note="All-time. Cache reads are context Claude re-reads each turn, so they dominate."
              />
              <table className="w-full text-left text-sm">
                <thead className="font-mono text-[11px] uppercase text-[#8e8374]">
                  <tr>
                    <th className="py-1.5 font-normal">Model</th>
                    <th className="py-1.5 font-normal text-right">Input</th>
                    <th className="py-1.5 font-normal text-right">Output</th>
                    <th className="py-1.5 font-normal text-right">
                      Cache read
                    </th>
                    <th className="py-1.5 font-normal text-right">
                      Cache write
                    </th>
                    <th className="py-1.5 font-normal text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="font-mono text-xs">
                  {data.models.map((m) => (
                    <tr key={m.id} className="border-t border-[#2f2923]">
                      <td className="py-1.5 font-sans text-sm text-[#f3ebdd]">
                        {m.name}
                      </td>
                      <td className="py-1.5 text-right text-[#8e8374]">
                        {formatCount(m.inputTokens)}
                      </td>
                      <td className="py-1.5 text-right text-[#8e8374]">
                        {formatCount(m.outputTokens)}
                      </td>
                      <td className="py-1.5 text-right text-[#8e8374]">
                        {formatCount(m.cacheReadInputTokens)}
                      </td>
                      <td className="py-1.5 text-right text-[#8e8374]">
                        {formatCount(m.cacheCreationInputTokens)}
                      </td>
                      <td className="py-1.5 text-right text-[#d9a55b]">
                        {formatCount(m.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
