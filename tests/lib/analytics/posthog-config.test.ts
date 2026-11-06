import { describe, expect, it, vi } from "vitest";

const posthog = vi.hoisted(() => ({ init: vi.fn() }));
vi.mock("posthog-js", () => ({ default: posthog }));

import { buildPosthogConfig, initPosthog } from "@/lib/analytics/posthog";
import { sanitizeEvent, withSite } from "@/lib/analytics/privacy";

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

  it("tags events with the site, then sanitizes them", () => {
    expect(config.before_send).toEqual([withSite, sanitizeEvent]);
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
