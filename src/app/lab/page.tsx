import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { generatePageMetadata } from "@/lib/metadata";
import { InternalRoutes, SUBDOMAINS } from "@/static/data";
import { PROFILES } from "@/static/profiles";

export const metadata: Metadata = generatePageMetadata({
  title: "Lab",
  description:
    "Experiments in AI systems, distributed systems, Linux and developer tools, done in the open, with the aim that you can repeat every number.",
  path: InternalRoutes.lab,
  keywords: [
    "AI systems",
    "distributed systems",
    "Linux",
    "developer tools",
    "benchmarks",
  ],
});

const AREAS = [
  {
    name: "AI systems",
    text: "Agents, search over your own data, and running models.",
  },
  {
    name: "Distributed systems",
    text: "Queues, sockets, uploads, and what happens when a part fails.",
  },
  {
    name: "Linux and systems",
    text: "Processes, memory, storage, and where the time goes.",
  },
  {
    name: "Developer tools",
    text: "Small programs that take dull work away.",
  },
];

/** Public repositories only. Say what the code does today, not what it may do. */
const PROJECTS = [
  {
    repo: "agentic-google-workspace-orchestrator",
    name: "Workspace agent",
    area: "AI systems",
    stack: "Python, PostgreSQL",
    text: "Answers questions across Gmail, Calendar and Drive. It asks before it changes anything.",
  },
  {
    repo: "scale-sockets-million",
    name: "Scale sockets",
    area: "Distributed systems",
    stack: "Go, Redis",
    text: "A WebSocket server that passes messages between copies of itself through Redis. No load test yet, so the million in its name is a goal, not a result.",
  },
  {
    repo: "Distributed-File-Chunk-Upload-System",
    name: "Chunked uploads",
    area: "Distributed systems",
    stack: "Go, Redis, S3",
    text: "Sends large files in 8 MB pieces, several at a time, and picks up where it stopped.",
  },
  {
    repo: "Operating-System-Learning-Implementation-Basics",
    name: "Operating system basics",
    area: "Linux and systems",
    stack: "C, C++",
    text: "Small programs I wrote to learn about processes, scheduling and memory allocation.",
  },
  {
    repo: "dsa-confidence-engine",
    name: "DSA approach checker",
    area: "Developer tools",
    stack: "Go",
    text: "Reads a solution and checks whether it really uses the algorithm its author says it uses.",
  },
  {
    repo: "dfs-based-repository-cleaning-engine",
    name: "Unused component cleaner",
    area: "Developer tools",
    stack: "Go",
    text: "Finds React components that nothing imports, removes them, and checks that the project still builds.",
  },
];

const blogUrl = `${SUBDOMAINS.blogs.replace(/\/$/, "")}/read`;
const textLink = "text-[#d9a55b] underline underline-offset-4";
const card =
  "group block rounded-2xl border border-[#2f2923] bg-[#161311]/90 p-5 hover:border-[#d9a55b]/40 transition-colors";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl sm:text-2xl font-serif text-[#f3ebdd]">{title}</h2>
      <div className="space-y-4 text-sm sm:text-base text-[#b9ae9d] leading-relaxed">
        {children}
      </div>
    </section>
  );
}

function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="flex items-start justify-between gap-3 text-base sm:text-lg font-semibold text-[#f3ebdd] group-hover:text-[#d9a55b] transition-colors">
      {children}
      <ArrowUpRight
        aria-hidden="true"
        className="mt-1 h-4 w-4 shrink-0 text-[#8e8374] group-hover:text-[#d9a55b] transition-colors"
      />
    </h3>
  );
}

export default function LabPage() {
  return (
    <main className="min-h-screen bg-transparent py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-12">
        <nav
          aria-label="Breadcrumbs"
          className="flex items-center gap-2 text-xs font-mono text-[#b9ae9d]"
        >
          <Link href="/" className="hover:text-[#d9a55b] transition-colors">
            Home
          </Link>
          <span>/</span>
          <span className="text-[#f3ebdd]">Lab</span>
        </nav>

        <header className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-serif text-[#f3ebdd] tracking-tight">
            Lab
          </h1>
          <p className="text-sm sm:text-base text-[#b9ae9d] max-w-2xl leading-relaxed">
            This is where I try things: build something small, measure it, and
            write down what happened, mistakes included. Most of the code is
            public, and I want every number to be one you can repeat on your own
            machine.
          </p>
        </header>

        <Section title="What I work on">
          <dl className="grid gap-x-8 gap-y-5 rounded-2xl border border-[#2f2923] bg-[#161311]/90 p-5 sm:grid-cols-2 sm:p-6">
            {AREAS.map((area) => (
              <div
                key={area.name}
                className="border-l border-[#d9a55b]/40 pl-4"
              >
                <dt className="font-semibold text-[#f3ebdd]">{area.name}</dt>
                <dd>{area.text}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Projects">
          <a
            href={SUBDOMAINS.holdfast}
            target="_blank"
            rel="noopener noreferrer"
            className={card}
          >
            <CardTitle>Holdfast</CardTitle>
            <p className="mt-2 text-sm">
              Backs up GitHub repositories, with their full history, to storage
              you own.
            </p>
          </a>
          <div className="grid gap-4 sm:grid-cols-2">
            {PROJECTS.map((project) => (
              <a
                key={project.repo}
                href={`${PROFILES.github}/${project.repo}`}
                target="_blank"
                rel="noopener noreferrer"
                className={card}
              >
                <CardTitle>{project.name}</CardTitle>
                <p className="mt-1 font-mono text-xs text-[#8e8374]">
                  {project.area} · {project.stack}
                </p>
                <p className="mt-3 text-sm">{project.text}</p>
              </a>
            ))}
          </div>
          <p>
            More public code is on{" "}
            <a
              href={PROFILES.github}
              target="_blank"
              rel="noopener noreferrer"
              className={textLink}
            >
              GitHub
            </a>
            .
          </p>
        </Section>

        <Section title="Measurements">
          <div className="space-y-3 rounded-2xl border border-[#2f2923] bg-[#161311]/90 p-5 sm:p-6">
            <p>
              There is no published benchmark yet. The first one is coming. Each
              one will come with:
            </p>
            <ul className="list-disc space-y-1 pl-5 marker:text-[#d9a55b]">
              <li>the code and the exact commands,</li>
              <li>the machine and the versions it ran on,</li>
              <li>the raw results, including the runs that went badly,</li>
              <li>what the test does not show.</li>
            </ul>
          </div>
        </Section>

        <Section title="Writing">
          <p>
            Longer notes about what I build and what breaks go on{" "}
            <a href={blogUrl} className={textLink}>
              my blog
            </a>
            .
          </p>
        </Section>

        <Section title="Work together">
          <p>
            If you want to repeat an experiment, find a mistake in one, or
            suggest the next one, I would like to hear from you. Hardware and
            infrastructure partners are welcome too.
          </p>
          <p>
            Write to me on the{" "}
            <Link href={InternalRoutes.contact} className={textLink}>
              contact page
            </Link>
            .
          </p>
        </Section>
      </div>
    </main>
  );
}
