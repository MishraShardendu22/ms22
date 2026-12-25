// @vitest-environment jsdom
// @vitest-environment-options {"url": "https://mishrashardendu22.dev/"}
import { afterEach, describe, expect, it, vi } from "vitest";

const posthog = vi.hoisted(() => ({ init: vi.fn() }));
vi.mock("posthog-js", () => ({ default: posthog }));

import { setConsent } from "@/lib/analytics/consent";
import {
  buildPosthogConfig,
  initPosthog,
  whileAnalyticsIsOn,
} from "@/lib/analytics/posthog";
import { sanitizeEvent, withSite } from "@/lib/analytics/privacy";
import { clearCookies } from "./browser";

afterEach(clearCookies);

describe("buildPosthogConfig", () => {
  const config = buildPosthogConfig("/ingest");

  it("sends to PostHog Cloud US through the proxy", () => {
    expect(config).toMatchObject({
      api_host: "/ingest",
      ui_host: "https://us.posthog.com",
      person_profiles: "identified_only",
      capture_pageview: "history_change",
      respect_dnt: false,
      opt_out_capturing_by_default: true,
      opt_out_persistence_by_default: true,
    });
  });

  it("captures clicks without replay or heatmaps", () => {
    expect(config.autocapture).toEqual({
      dom_event_allowlist: ["click", "submit"],
    });
    expect(config.disable_session_recording).toBe(true);
    expect(config.capture_heatmaps).toBe(false);
  });

  it("asks for no feature flags, keeps no queue and one cookie", () => {
    expect(config).toMatchObject({
      advanced_disable_feature_flags: true,
      request_batching: false,
      cookieWinsOnConflict: false,
    });
  });

  it("checks the choice, tags events with the site, then sanitizes them", () => {
    expect(config.before_send).toEqual([
      whileAnalyticsIsOn,
      withSite,
      sanitizeEvent,
    ]);
  });

  it("drops events once the shared cookie says off", () => {
    const event = { uuid: "1", event: "$pageview", properties: {} };
    expect(whileAnalyticsIsOn(event)).toBe(event);
    setConsent("denied");
    expect(whileAnalyticsIsOn(event)).toBeNull();
  });
});

describe("initPosthog", () => {
  it("initializes posthog-js with the key and the settings", () => {
    const instance = initPosthog("phc_test", "/ingest");
    expect(instance).toBe(posthog);
    expect(posthog.init).toHaveBeenCalledWith(
      "phc_test",
      buildPosthogConfig("/ingest"),
    );
  });
});
