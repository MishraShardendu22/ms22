import type { Metadata } from "next";
import Link from "next/link";
import { AnalyticsSettings } from "@/component/Analytics/AnalyticsSettings";
import { analyticsKey } from "@/lib/analytics/config";
import { generatePageMetadata } from "@/lib/metadata";

export const metadata: Metadata = generatePageMetadata({
  title: "Privacy",
  description:
    "What this site records about visits, which cookies it sets, and how to turn analytics off.",
  path: "/privacy",
  keywords: ["privacy", "analytics", "cookies"],
});

function Section({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="space-y-3">
      <h2 className="text-xl sm:text-2xl font-serif text-[#f3ebdd]">{title}</h2>
      <div className="space-y-3 text-sm sm:text-base text-[#b9ae9d] leading-relaxed">
        {children}
      </div>
    </section>
  );
}

const code = "font-mono text-[#e6b56c]";

export default function PrivacyPage() {
  // PostHog runs only when the build has a project key.
  const posthog = analyticsKey() !== "";
  const tools = posthog ? "PostHog or Ahrefs" : "Ahrefs";

  return (
    <main className="min-h-screen bg-transparent py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-10">
        <nav
          aria-label="Breadcrumbs"
          className="flex items-center gap-2 text-xs font-mono text-[#b9ae9d]"
        >
          <Link href="/" className="hover:text-[#d9a55b] transition-colors">
            Home
          </Link>
          <span>/</span>
          <span className="text-[#f3ebdd]">Privacy</span>
        </nav>

        <header className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-serif text-[#f3ebdd] tracking-tight">
            Privacy
          </h1>
          <p className="text-sm sm:text-base text-[#b9ae9d] leading-relaxed">
            This site has no accounts for visitors. It records how it is used so
            I can see which pages and projects visitors find useful.
          </p>
        </header>

        <div className="rounded-2xl border border-[#2f2923] bg-[#161311]/90 p-5 sm:p-8 space-y-10">
          <Section title="What is recorded">
            {posthog && (
              <p>
                <strong className="text-[#f3ebdd]">PostHog</strong> (PostHog
                Inc., servers in the United States) receives the pages you view,
                the links and buttons you click, how fast pages load, your
                browser, operating system and screen size, the site that sent
                you, and your IP address, which gives an approximate location.
                Web addresses are sent without their query strings, except
                campaign tags (<span className={code}>utm_*</span>) and page
                numbers. Screen recording is off. PostHog never receives your
                name: visitors never sign in, so your visits are linked by a
                random ID in your browser. What you type into the contact form
                is not sent to PostHog.
              </p>
            )}
            <p>
              <strong className="text-[#f3ebdd]">Ahrefs Web Analytics</strong>{" "}
              counts page views, the site that sent you, your browser and your
              country.
            </p>
            <p>
              <strong className="text-[#f3ebdd]">Vercel Web Analytics</strong>{" "}
              and <strong className="text-[#f3ebdd]">Speed Insights</strong>{" "}
              count page views and measure page speed without cookies. They are
              part of the hosting and are not affected by the setting below.
            </p>
            <p>
              Messages sent through the contact form are delivered to me by
              email through Resend and are not sent to any analytics service.
            </p>
            <p>
              Some images load straight from Cloudinary and GitHub, which see
              your IP address and browser. The setting below does not change
              that.
            </p>
          </Section>

          <Section title="Cookies">
            {posthog && (
              <p>
                While analytics is on, PostHog keeps one cookie (
                <span className={code}>ph_</span> followed by the project key)
                and data in your browser&apos;s local and session storage to
                recognise your browser on your next visit.
              </p>
            )}
            <p>
              If you turn analytics off or on, the cookie{" "}
              <span className={code}>holdfast_analytics_consent</span> remembers
              that choice for 180 days. If you turn it off, the same choice is
              also stored as <span className={code}>ghb_analytics_consent</span>
              , the cookie&apos;s earlier name. Both are set on
              mishrashardendu22.dev, so your choice also applies to the Holdfast
              sites under that domain. My blog does not read it.
            </p>
          </Section>

          <Section id="analytics" title="Turning analytics off">
            <p>
              Analytics is on unless you turn it off. If your browser sends
              Global Privacy Control (Brave does by default; Firefox has a
              setting), it is off from your first visit and nothing is sent to{" "}
              {tools}.
            </p>
            <p>
              {posthog &&
                "Turning it off stops PostHog at once and deletes its cookie and stored data from this browser. "}
              Ahrefs, once loaded, keeps counting pages until you reload this
              site or come back later.
            </p>
            <AnalyticsSettings defaultOpen />
          </Section>

          <Section id="instagram" title="My Instagram posting tool">
            <p>
              I publish to my own Instagram account with a small program that I
              wrote. It uses Meta&apos;s official Instagram API. Nobody else can
              connect an account to it.
            </p>
            <p>
              The program uses my access token, my posts, their statistics and
              the comments under them, which carry the username of the person
              who wrote them. It does not store comments or usernames, does not
              share them and does not use them for advertising.
            </p>
            <p>
              You can delete your comment on Instagram at any time. To ask what
              I hold about you, or to have it deleted, use the contact page.
            </p>
          </Section>

          <Section title="Questions">
            <p>
              Use the{" "}
              <Link
                href="/contact"
                className="text-[#d9a55b] underline-offset-4 hover:underline"
              >
                contact page
              </Link>
              .
            </p>
          </Section>
        </div>
      </div>
    </main>
  );
}
