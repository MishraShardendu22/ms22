import type { CaptureResult } from "posthog-js";
import { ANALYTICS_SITE, INGEST_PATH, isPrivatePath } from "./config";

/**
 * What PostHog may see, as pure functions so the rules are tested:
 *
 * - URLs keep their path and only the utm_* campaign tags and this site's
 *   page numbers (page, projectsPage, ...). Anything else, such as the
 *   secret= of /api/skills/revalidate, never leaves the browser. That
 *   includes the ad click IDs and search words posthog-js copies out of URLs.
 * - Nothing is captured for /review, /api/* or the /ingest proxy.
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
  return (
    isPrivatePath(pathname) ||
    EXCLUDED_PREFIXES.some((prefix) => path.startsWith(prefix))
  );
}

// $current_url, $referrer, $initial_current_url, $prev_pageview_url,
// $external_click_url, and in $elements attr__href and attr__src.
function isUrlProperty(name: string): boolean {
  return /(url|referrer|href|src)$/i.test(name) && name !== "$referring_domain";
}

// posthog-js' own list, which it does not export, $fbc and $fbp, Meta's IDs
// made from fbclid, and ph_keyword, the search words of a visit from a search
// engine. Each also comes as $initial_<name> and $session_entry_<name>.
const COPIED_PARAM =
  /^(\$|\$initial_|\$session_entry_)?(gclid|gclsrc|dclid|gbraid|wbraid|fbclid|fbc|fbp|msclkid|twclid|li_fat_id|igshid|ttclid|rdt_cid|epik|qclid|s[cs]cid|oppref|bfcid|irclid|_kx|gad_source|mc_cid|ph_keyword)$/i;

/** A link's target: trimmed like every URL, and without an email address. */
function sanitizeLink(value: string): string {
  if (/^mailto:/i.test(value)) return "mailto:";
  return value.includes("?") ? sanitizeUrl(value) : value;
}

// tag.class:href="..."attr__href="..."text="..."
const CHAIN_LINK = /(\b(?:attr__)?(?:href|src|action))="((?:[^"\\]|\\.)*)"/g;

function sanitizeProperties(properties: Record<string, unknown>): void {
  for (const [name, value] of Object.entries(properties)) {
    if (COPIED_PARAM.test(name)) {
      delete properties[name];
    } else if (name === "$elements_chain" && typeof value === "string") {
      properties[name] = value.replace(
        CHAIN_LINK,
        (_, attribute: string, link: string) =>
          `${attribute}="${sanitizeLink(link)}"`,
      );
    } else if (typeof value === "string") {
      if (isUrlProperty(name)) properties[name] = sanitizeLink(value);
    } else if (value && typeof value === "object") {
      // $elements, $set, $web_vitals_LCP_event and its attribution.
      sanitizeProperties(value as Record<string, unknown>);
    }
  }
}

// What posthog-js notes about the page before this one and the first page of
// the session, on events of every later page.
const EARLIER_PAGES = ["$prev_pageview_", "$session_entry_"];

function forgetExcludedPages(properties: Record<string, unknown>): void {
  for (const prefix of EARLIER_PAGES) {
    const path = properties[`${prefix}pathname`];
    if (typeof path !== "string" || !isExcludedPath(path)) continue;
    for (const name of Object.keys(properties)) {
      if (name.startsWith(prefix)) delete properties[name];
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

/** The page of the event. Buffered events can name two: both count. */
function eventPaths(properties: Record<string, unknown>): string[] {
  const { $pathname: pathname, $current_url: url } = properties;
  const paths = typeof pathname === "string" ? [pathname] : [];
  const fromUrl = typeof url === "string" ? parseUrl(url)?.pathname : undefined;
  return fromUrl ? [...paths, fromUrl] : paths;
}

/** posthog-js before_send: drops excluded paths and trims every URL. */
export function sanitizeEvent(
  event: CaptureResult | null,
): CaptureResult | null {
  if (!event) return null;
  const properties = event.properties ?? {};
  if (eventPaths(properties).some(isExcludedPath)) return null;

  if ("$heatmap_data" in properties) {
    properties.$heatmap_data = sanitizeHeatmapData(properties.$heatmap_data);
  }
  forgetExcludedPages(properties);
  sanitizeProperties(properties);
  for (const set of [event.$set, event.$set_once]) {
    if (set) sanitizeProperties(set);
  }
  event.properties = properties;
  return event;
}

/** posthog-js before_send: tags the event with this site. */
export function withSite(event: CaptureResult | null): CaptureResult | null {
  if (event) event.properties = { ...event.properties, site: ANALYTICS_SITE };
  return event;
}
