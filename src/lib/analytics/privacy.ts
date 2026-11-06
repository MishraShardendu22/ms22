import type { CaptureResult } from "posthog-js";
import { ANALYTICS_SITE, INGEST_PATH } from "./config";

/**
 * What PostHog may see, as pure functions so the rules are tested:
 *
 * - URLs keep their path and only the utm_* campaign tags and this site's
 *   page numbers (page, projectsPage, ...). Anything else, such as the
 *   secret= of /api/skills/revalidate, never leaves the browser.
 * - Nothing is captured for /api/* or the /ingest proxy.
 * - Every event carries site: "personal".
 */

const KEPT_PARAMS = new Set([
  "page",
  "projectspage",
  "experiencespage",
  "volunteerpage",
  "certificatespage",
]);

const EXCLUDED_PREFIXES = ["/api/", `${INGEST_PATH}/`];

function isKeptParam(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.startsWith("utm_") || KEPT_PARAMS.has(lower);
}

const RELATIVE_ORIGIN = "http://relative.invalid";

function parseUrl(value: string): URL | null {
  try {
    return new URL(value, RELATIVE_ORIGIN);
  } catch {
    return null;
  }
}

/** The URL without query parameters other than the kept ones. */
export function sanitizeUrl(value: string): string {
  const url = parseUrl(value);
  if (!url) return value;
  const kept = new URLSearchParams();
  for (const [name, param] of url.searchParams) {
    if (isKeptParam(name)) kept.append(name, param);
  }
  const query = kept.toString();
  url.search = query ? `?${query}` : "";
  return url.origin === RELATIVE_ORIGIN
    ? `${url.pathname}${url.search}${url.hash}`
    : url.toString();
}

export function isExcludedPath(pathname: string): boolean {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return EXCLUDED_PREFIXES.some((prefix) => path.startsWith(prefix));
}

// $current_url, $referrer, $initial_current_url, $prev_pageview_url,
// $external_click_url, ...
function isUrlProperty(name: string): boolean {
  return /(url|referrer)$/i.test(name) && name !== "$referring_domain";
}

function sanitizeUrlProperties(properties: Record<string, unknown>): void {
  for (const [name, value] of Object.entries(properties)) {
    if (typeof value === "string" && isUrlProperty(name)) {
      properties[name] = sanitizeUrl(value);
    }
  }
}

// Heatmap batches are keyed by page URL.
function sanitizeHeatmapData(data: unknown): unknown {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return data;
  }
  const byUrl: Record<string, unknown[]> = {};
  for (const [url, points] of Object.entries(data)) {
    const key = sanitizeUrl(url);
    const list = Array.isArray(points) ? points : [points];
    byUrl[key] = [...(byUrl[key] ?? []), ...list];
  }
  return byUrl;
}

function eventPath(properties: Record<string, unknown>): string | null {
  const pathname = properties.$pathname;
  if (typeof pathname === "string") return pathname;
  const url = properties.$current_url;
  return typeof url === "string" ? (parseUrl(url)?.pathname ?? null) : null;
}

/** posthog-js before_send: drops excluded paths and trims every URL. */
export function sanitizeEvent(
  event: CaptureResult | null,
): CaptureResult | null {
  if (!event) return null;
  const properties = event.properties ?? {};
  const path = eventPath(properties);
  if (path !== null && isExcludedPath(path)) return null;

  sanitizeUrlProperties(properties);
  if ("$heatmap_data" in properties) {
    properties.$heatmap_data = sanitizeHeatmapData(properties.$heatmap_data);
  }
  for (const key of ["$set", "$set_once"] as const) {
    const set = event[key] ?? properties[key];
    if (set && typeof set === "object") {
      sanitizeUrlProperties(set as Record<string, unknown>);
    }
  }
  event.properties = properties;
  return event;
}

/** posthog-js before_send: tags the event with this site. */
export function withSite(event: CaptureResult | null): CaptureResult | null {
  if (event) event.properties = { ...event.properties, site: ANALYTICS_SITE };
  return event;
}
