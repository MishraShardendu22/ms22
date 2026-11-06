import posthog, { type PostHog, type PostHogConfig } from "posthog-js";
import { POSTHOG_DEFAULTS, POSTHOG_UI_HOST } from "./config";
import { sanitizeEvent, withSite } from "./privacy";

/**
 * posthog-js and its settings. client.ts imports this module only when the
 * key is set and analytics is on, once the browser is idle, so none of it
 * (privacy.ts included) is in the first-load JavaScript.
 */

/** The posthog.init options; exported for the tests. */
export function buildPosthogConfig(apiHost: string): Partial<PostHogConfig> {
  return {
    api_host: apiHost,
    ui_host: POSTHOG_UI_HOST,
    defaults: POSTHOG_DEFAULTS,
    person_profiles: "identified_only",
    // This site keeps its own PostHog cookie, on its own host.
    persistence: "localStorage+cookie",
    cross_subdomain_cookie: false,
    // posthog-js starts only while analytics is on; these keep it from
    // capturing or storing anything should its stored state disagree.
    opt_out_capturing_by_default: true,
    opt_out_persistence_by_default: true,
    // Global Privacy Control is handled in consent.ts; DNT is not a choice.
    respect_dnt: false,
    capture_pageview: "history_change",
    capture_pageleave: true,
    autocapture: { dom_event_allowlist: ["click", "submit"] },
    capture_dead_clicks: true,
    // Every page here is public and read before a visitor decides, like the
    // dashboard's marketing pages: page views and clicks answer the
    // questions, so there are no heatmaps and no session replay.
    capture_heatmaps: false,
    capture_performance: { web_vitals: true, network_timing: false },
    disable_session_recording: true,
    before_send: [withSite, sanitizeEvent],
  };
}

/** Initializes posthog-js and returns it. */
export function initPosthog(key: string, apiHost: string): PostHog {
  posthog.init(key, buildPosthogConfig(apiHost));
  return posthog;
}
