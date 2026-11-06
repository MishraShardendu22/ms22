import type { CaptureResult } from "posthog-js";
import { describe, expect, it } from "vitest";
import {
  isExcludedPath,
  sanitizeEvent,
  sanitizeUrl,
  withSite,
} from "@/lib/analytics/privacy";

function event(
  properties: Record<string, unknown>,
  extra: Partial<CaptureResult> = {},
): CaptureResult {
  return {
    uuid: "1",
    event: "$pageview",
    properties,
    ...extra,
  } as CaptureResult;
}

describe("sanitizeUrl", () => {
  it("keeps utm_* tags and page numbers, drops everything else", () => {
    expect(
      sanitizeUrl(
        "https://mishrashardendu22.is-a.dev/projects?page=2&utm_source=x&secret=abc&token=1#top",
      ),
    ).toBe(
      "https://mishrashardendu22.is-a.dev/projects?page=2&utm_source=x#top",
    );
    expect(sanitizeUrl("/?projectsPage=3&email=a%40b.c")).toBe(
      "/?projectsPage=3",
    );
  });

  it("removes the query string when nothing is kept", () => {
    expect(
      sanitizeUrl(
        "https://mishrashardendu22.is-a.dev/api/skills/revalidate?secret=s",
      ),
    ).toBe("https://mishrashardendu22.is-a.dev/api/skills/revalidate");
  });

  it("returns values that are not URLs unchanged", () => {
    expect(sanitizeUrl("http://[bad")).toBe("http://[bad");
  });
});

describe("isExcludedPath", () => {
  it("excludes the API and the PostHog proxy", () => {
    expect(isExcludedPath("/api/contact")).toBe(true);
    expect(isExcludedPath("/ingest")).toBe(true);
    expect(isExcludedPath("/ingest/e/")).toBe(true);
    expect(isExcludedPath("/apis")).toBe(false);
    expect(isExcludedPath("/projects")).toBe(false);
  });
});

describe("sanitizeEvent", () => {
  it("drops events from excluded paths", () => {
    expect(sanitizeEvent(event({ $pathname: "/api/contact" }))).toBeNull();
    expect(
      sanitizeEvent(
        event({ $current_url: "https://mishrashardendu22.is-a.dev/ingest/e/" }),
      ),
    ).toBeNull();
    expect(sanitizeEvent(null)).toBeNull();
  });

  it("strips sensitive query parameters from every URL property", () => {
    const result = sanitizeEvent(
      event(
        {
          $pathname: "/",
          $current_url:
            "https://mishrashardendu22.is-a.dev/?secret=s&utm_medium=social",
          $referrer: "https://example.com/search?q=shardendu",
          $referring_domain: "example.com",
          $external_click_url: "https://github.com/x?tab=repositories",
          $heatmap_data: {
            "https://mishrashardendu22.is-a.dev/?secret=s": [{ x: 1 }],
            "https://mishrashardendu22.is-a.dev/?other=1": [{ x: 2 }],
          },
        },
        {
          $set_once: {
            $initial_current_url:
              "https://mishrashardendu22.is-a.dev/?secret=s",
          },
        },
      ),
    );
    expect(result?.properties).toMatchObject({
      $current_url: "https://mishrashardendu22.is-a.dev/?utm_medium=social",
      $referrer: "https://example.com/search",
      $referring_domain: "example.com",
      $external_click_url: "https://github.com/x",
      $heatmap_data: {
        "https://mishrashardendu22.is-a.dev/": [{ x: 1 }, { x: 2 }],
      },
    });
    expect(result?.$set_once).toEqual({
      $initial_current_url: "https://mishrashardendu22.is-a.dev/",
    });
  });
});

describe("withSite", () => {
  it('tags every event with site "personal"', () => {
    expect(withSite(event({ a: 1 }))?.properties).toEqual({
      a: 1,
      site: "personal",
    });
    expect(withSite(null)).toBeNull();
  });
});
