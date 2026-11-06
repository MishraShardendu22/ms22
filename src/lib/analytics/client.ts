import type { PostHog } from "posthog-js";
import {
  AHREFS_KEY,
  AHREFS_SCRIPT_URL,
  analyticsApiHost,
  analyticsKey,
} from "./config";
import { type AnalyticsConsent, getConsent, subscribeConsent } from "./consent";
import {
  type AnalyticsEventName,
  type AnalyticsEvents,
  clickEventFor,
} from "./events";

/**
 * The browser side of analytics (docs/ANALYTICS.md), started once from
 * src/instrumentation-client.ts.
 *
 * - PostHog runs only with NEXT_PUBLIC_POSTHOG_KEY set at build time and
 *   analytics on (consent.ts). posthog-js and its settings (posthog.ts) are
 *   a separate chunk, imported when the browser is idle, so they never
 *   delay the first render or add to the first-load JavaScript. Without the
 *   key nothing is imported, stored or sent.
 * - Ahrefs Web Analytics loads only while analytics is on, key or not.
 * - track() and the click listener do nothing while PostHog is not running.
 */

const MAX_PENDING = 20;
const IDLE_TIMEOUT_MS = 4000;

let started = false;
let loading = false;
let ahrefsLoaded = false;
// Set once posthog-js has loaded and been initialized.
let posthog: PostHog | null = null;
let unsubscribe: (() => void) | null = null;
// Events tracked before posthog-js finished loading.
const pending: Array<[AnalyticsEventName, Record<string, unknown>]> = [];

function whenIdle(callback: () => void): void {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(callback, { timeout: IDLE_TIMEOUT_MS });
  } else {
    window.setTimeout(callback, 1);
  }
}

function loadAhrefs(): void {
  if (ahrefsLoaded) return;
  ahrefsLoaded = true;
  const script = document.createElement("script");
  script.src = AHREFS_SCRIPT_URL;
  script.async = true;
  script.setAttribute("data-key", AHREFS_KEY);
  document.head.appendChild(script);
}

function optOut(instance: PostHog): void {
  instance.opt_out_capturing();
}

function flushPending(instance: PostHog): void {
  for (const [event, properties] of pending.splice(0)) {
    instance.capture(event, properties);
  }
}

async function initPosthog(key: string): Promise<void> {
  if (loading || posthog) return;
  loading = true;
  try {
    const { initPosthog: init } = await import("./posthog");
    const instance = init(key, analyticsApiHost());
    posthog = instance;
    if (instance.get_explicit_consent_status() !== "granted") {
      instance.opt_in_capturing({ captureEventName: false });
    }
    if (getConsent() === "granted") {
      flushPending(instance);
    } else {
      // Turned off while the chunk was loading.
      optOut(instance);
      clearPosthogStorage(key);
    }
  } catch {
    // Blocked or offline: the next choice or page load tries again.
  } finally {
    loading = false;
  }
}

/**
 * Deletes what posthog-js stored on this host: its ph_<key>_posthog cookie
 * and local storage. Needed when analytics was turned off on another of the
 * owner's sites, since that site cannot reach this host's storage.
 */
export function clearPosthogStorage(key: string): void {
  const prefix = `ph_${key}_posthog`;
  for (const part of document.cookie.split(";")) {
    const name = part.trim().split("=")[0] ?? "";
    if (name.startsWith(prefix)) {
      // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not in every browser this site supports
      document.cookie = `${name}=; Path=/; Max-Age=0`;
    }
  }
  try {
    const storage = window.localStorage;
    for (let i = storage.length - 1; i >= 0; i--) {
      const item = storage.key(i);
      if (item?.startsWith(prefix)) storage.removeItem(item);
    }
  } catch {
    // Storage blocked: there is nothing to remove.
  }
}

function applyConsent(consent: AnalyticsConsent): void {
  const key = analyticsKey();
  if (consent === "granted") {
    whenIdle(loadAhrefs);
    if (!key) return;
    if (posthog) posthog.opt_in_capturing({ captureEventName: false });
    else whenIdle(() => void initPosthog(key));
    return;
  }
  // Ahrefs cannot be unloaded; it is not loaded again from the next page.
  pending.length = 0;
  if (!key) return;
  if (posthog) optOut(posthog);
  clearPosthogStorage(key);
}

function onClick(event: MouseEvent): void {
  if (event.type === "auxclick" && event.button !== 1) return;
  const link =
    event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!link) return;
  const click = clickEventFor(
    link.getAttribute("href") ?? "",
    (name) => link.getAttribute(name),
    window.location.host,
  );
  if (click) track(click.event, click.properties);
}

/** Called once from src/instrumentation-client.ts. */
export function startAnalytics(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  const key = analyticsKey();
  if (getConsent() === "granted") {
    applyConsent("granted");
  } else if (key) {
    clearPosthogStorage(key);
  }
  unsubscribe = subscribeConsent(applyConsent);
  if (!key) return;
  document.addEventListener("click", onClick, { capture: true });
  document.addEventListener("auxclick", onClick, { capture: true });
}

/**
 * Sends a named event. Before posthog-js has loaded the event waits (up to
 * MAX_PENDING); without the key or with analytics off it is dropped.
 */
export function track<E extends AnalyticsEventName>(
  event: E,
  properties: AnalyticsEvents[E],
): void {
  if (typeof window === "undefined" || !analyticsKey()) return;
  if (getConsent() !== "granted") return;
  if (posthog) posthog.capture(event, properties);
  else if (pending.length < MAX_PENDING) pending.push([event, properties]);
}

/** For the tests: forget everything this module started. */
export function resetAnalyticsForTest(): void {
  unsubscribe?.();
  unsubscribe = null;
  document.removeEventListener("click", onClick, { capture: true });
  document.removeEventListener("auxclick", onClick, { capture: true });
  started = false;
  loading = false;
  ahrefsLoaded = false;
  posthog = null;
  pending.length = 0;
}
