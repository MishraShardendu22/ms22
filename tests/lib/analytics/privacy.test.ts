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
        "https://mishrashardendu22.dev/projects?page=2&utm_source=x&secret=abc&token=1#top",
      ),
    ).toBe("https://mishrashardendu22.dev/projects?page=2&utm_source=x#top");
    expect(sanitizeUrl("/?projectsPage=3&email=a%40b.c")).toBe(
      "/?projectsPage=3",
    );
  });

  it("removes the query string when nothing is kept", () => {
    expect(
      sanitizeUrl(
        "https://mishrashardendu22.dev/api/skills/revalidate?secret=s",
      ),
    ).toBe("https://mishrashardendu22.dev/api/skills/revalidate");
  });

  it("returns values that are not URLs unchanged", () => {
    expect(sanitizeUrl("http://[bad")).toBe("http://[bad");
  });
});

describe("isExcludedPath", () => {
  it("excludes the owner's page, the API and the PostHog proxy", () => {
    expect(isExcludedPath("/review")).toBe(true);
    expect(isExcludedPath("/review/")).toBe(true);
    expect(isExcludedPath("/api/contact")).toBe(true);
    expect(isExcludedPath("/ingest")).toBe(true);
    expect(isExcludedPath("/ingest/e/")).toBe(true);
    expect(isExcludedPath("/apis")).toBe(false);
    expect(isExcludedPath("/reviews")).toBe(false);
    expect(isExcludedPath("/projects")).toBe(false);
  });
});

describe("sanitizeEvent", () => {
  it("drops events from excluded paths", () => {
    expect(sanitizeEvent(event({ $pathname: "/api/contact" }))).toBeNull();
    expect(sanitizeEvent(event({ $pathname: "/review" }))).toBeNull();
    expect(
      sanitizeEvent(
        event({ $current_url: "https://mishrashardendu22.dev/ingest/e/" }),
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
            "https://mishrashardendu22.dev/?secret=s&utm_medium=social",
          $referrer: "https://example.com/search?q=shardendu",
          $referring_domain: "example.com",
          $external_click_url: "https://github.com/x?tab=repositories",
          $heatmap_data: {
            "https://mishrashardendu22.dev/?secret=s": [{ x: 1 }],
            "https://mishrashardendu22.dev/?other=1": [{ x: 2 }],
          },
        },
        {
          $set_once: {
            $initial_current_url: "https://mishrashardendu22.dev/?secret=s",
          },
        },
      ),
    );
    expect(result?.properties).toMatchObject({
      $current_url: "https://mishrashardendu22.dev/?utm_medium=social",
      $referrer: "https://example.com/search",
      $referring_domain: "example.com",
      $external_click_url: "https://github.com/x",
      $heatmap_data: {
        "https://mishrashardendu22.dev/": [{ x: 1 }, { x: 2 }],
      },
    });
    expect(result?.$set_once).toEqual({
      $initial_current_url: "https://mishrashardendu22.dev/",
    });
  });
});

describe("sanitizeEvent on what posthog-js adds by itself", () => {
  it("removes ad click IDs and search words", () => {
    const result = sanitizeEvent(
      event({
        $pathname: "/",
        fbclid: "x",
        $session_entry_gclid: "x",
        $initial_ScCid: "x",
        ph_keyword: "x",
        utm_source: "github",
      }),
    );
    expect(result?.properties).toEqual({
      $pathname: "/",
      utm_source: "github",
    });
    const person = sanitizeEvent(
      event({ $pathname: "/" }, { $set: { $fbc: "fb.1.2.x", $os: "Linux" } }),
    );
    expect(person?.$set).toEqual({ $os: "Linux" });
  });

  it("trims clicked links and nested addresses", () => {
    const result = sanitizeEvent(
      event({
        $pathname: "/",
        $elements_chain:
          'a.link:attr__href="https://x.dev/a?token=s"href="https://x.dev/a?token=s"nth-child="1"text="a ? b";a:href="mailto:me@x.dev"text="Mail"',
        $elements: [{ tag_name: "img", attr__src: "/api/media/a?t=s" }],
        $web_vitals_LCP_event: {
          $current_url: "https://mishrashardendu22.dev/?secret=s",
          attribution: { url: "https://x.dev/i.png?sig=s", element: "a?b" },
        },
      }),
    );
    expect(result?.properties).toEqual({
      $pathname: "/",
      $elements_chain:
        'a.link:attr__href="https://x.dev/a"href="https://x.dev/a"nth-child="1"text="a ? b";a:href="mailto:"text="Mail"',
      $elements: [{ tag_name: "img", attr__src: "/api/media/a" }],
      $web_vitals_LCP_event: {
        $current_url: "https://mishrashardendu22.dev/",
        attribution: { url: "https://x.dev/i.png", element: "a?b" },
      },
    });
  });

  it("does not tell a later page's event about /review", () => {
    const result = sanitizeEvent(
      event({
        $pathname: "/links",
        $prev_pageview_pathname: "/review",
        $prev_pageview_duration: 12,
        $session_entry_pathname: "/review",
        $session_entry_url: "https://mishrashardendu22.dev/review",
      }),
    );
    expect(result?.properties).toEqual({ $pathname: "/links" });
    expect(
      sanitizeEvent(
        event({
          $pathname: "/links",
          $current_url: "https://mishrashardendu22.dev/review",
        }),
      ),
    ).toBeNull();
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
