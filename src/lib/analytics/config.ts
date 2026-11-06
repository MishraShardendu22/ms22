/**
 * Product analytics settings (docs/ANALYTICS.md). The site sends to the same
 * PostHog Cloud US project as the owner's other sites; every event carries
 * site: "personal" so the project can tell them apart.
 */

export const ANALYTICS_SITE = "personal";

/** Same-origin path that next.config.ts rewrites to PostHog. */
export const INGEST_PATH = "/ingest";
export const POSTHOG_API_HOST = "https://us.i.posthog.com";
export const POSTHOG_ASSET_HOST = "https://us-assets.i.posthog.com";
export const POSTHOG_UI_HOST = "https://us.posthog.com";
// posthog-js recommended settings as of this date; bump it deliberately.
export const POSTHOG_DEFAULTS = "2026-08-30";

// Shared with the docs, design and dashboard sites, so one choice covers all.
export const CONSENT_COOKIE = "ghb_analytics_consent";
export const CONSENT_MAX_AGE_SECONDS = 180 * 24 * 60 * 60;
export const COOKIE_PROBE = "ghb_cookie_probe";

export const AHREFS_SCRIPT_URL = "https://analytics.ahrefs.com/analytics.js";
export const AHREFS_KEY = "j/U02GSMOQ3sXSG4XtOwPA";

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
