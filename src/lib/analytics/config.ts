/**
 * Product analytics settings (docs/ANALYTICS.md). The site sends to the same
 * PostHog Cloud US project as the owner's other sites; every event carries
 * site: "personal" so the project can tell them apart.
 */

export const ANALYTICS_SITE = "personal";

/** Same-origin path that src/app/ingest passes on to PostHog (ingestProxy.ts). */
export const INGEST_PATH = "/ingest";
export const POSTHOG_API_HOST = "https://us.i.posthog.com";
export const POSTHOG_ASSET_HOST = "https://us-assets.i.posthog.com";
export const POSTHOG_UI_HOST = "https://us.posthog.com";
// posthog-js recommended settings as of this date; bump it deliberately.
export const POSTHOG_DEFAULTS = "2026-08-30";

// Shared with the Holdfast dashboard, docs and design sites, so one choice covers all.
export const CONSENT_COOKIE = "holdfast_analytics_consent";
// The cookie's name before those sites were renamed. They still honour a choice
// under it until 180 days after the rename; remove it here when they do.
export const LEGACY_CONSENT_COOKIE = "ghb_analytics_consent";
export const CONSENT_MAX_AGE_SECONDS = 180 * 24 * 60 * 60;
export const COOKIE_PROBE = "holdfast_cookie_probe";

export const AHREFS_SCRIPT_URL = "https://analytics.ahrefs.com/analytics.js";
export const AHREFS_KEY = "j/U02GSMOQ3sXSG4XtOwPA";

/** The owner's pages: drafts and a login, so PostHog and Ahrefs stay out. */
const PRIVATE_PATHS = ["/review"];

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

/**
 * NEXT_PUBLIC_POSTHOG_KEY, inlined by Next.js at build time. Empty means
 * PostHog is off: posthog-js is never fetched and nothing is sent.
 */
export function analyticsKey(): string {
  return process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim() ?? "";
}

/** NEXT_PUBLIC_POSTHOG_HOST, or the same-origin proxy. */
export function analyticsApiHost(): string {
  return process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || INGEST_PATH;
}
