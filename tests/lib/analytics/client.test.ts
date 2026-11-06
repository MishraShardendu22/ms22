// @vitest-environment jsdom
// @vitest-environment-options {"url": "https://mishrashardendu22.is-a.dev/"}
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const posthog = vi.hoisted(() => ({
  capture: vi.fn(),
  opt_in_capturing: vi.fn(),
  opt_out_capturing: vi.fn(),
  get_explicit_consent_status: vi.fn(() => "pending"),
}));
const initPosthog = vi.hoisted(() => vi.fn(() => posthog));
const imported = vi.hoisted(() => ({ count: 0 }));

// The lazily imported chunk with posthog-js (posthog-config.test.ts covers
// its settings). Counting imports shows whether it was fetched at all.
vi.mock("@/lib/analytics/posthog", () => {
  imported.count += 1;
  return { initPosthog };
});

import {
  resetAnalyticsForTest,
  startAnalytics,
  track,
} from "@/lib/analytics/client";
import { setConsent } from "@/lib/analytics/consent";
import { clearCookies, setGlobalPrivacyControl, writeCookie } from "./browser";

const KEY = "phc_test";

function ahrefsScripts() {
  return document.querySelectorAll(
    'script[src="https://analytics.ahrefs.com/analytics.js"]',
  );
}

// requestIdleCallback is missing in jsdom, so work runs after a timeout.
async function idle() {
  await new Promise((resolve) => setTimeout(resolve, 20));
}

const fetchSpy = vi.fn();
// jsdom cannot follow links.
const stayOnPage = (event: Event) => event.preventDefault();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchSpy);
  document.addEventListener("click", stayOnPage);
  for (const fn of Object.values(posthog)) fn.mockClear();
  initPosthog.mockClear();
  posthog.get_explicit_consent_status.mockReturnValue("pending");
});

afterEach(() => {
  resetAnalyticsForTest();
  document.removeEventListener("click", stayOnPage);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  clearCookies();
  localStorage.clear();
  for (const script of ahrefsScripts()) script.remove();
  setGlobalPrivacyControl(undefined);
  fetchSpy.mockReset();
});

describe("without NEXT_PUBLIC_POSTHOG_KEY", () => {
  it("never loads posthog-js and sends nothing", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    startAnalytics();
    track("email_clicked", {});
    document.body.innerHTML = '<a href="https://github.com/x">x</a>';
    document
      .querySelector("a")
      ?.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true }),
      );
    await idle();

    expect(imported.count).toBe(0);
    expect(initPosthog).not.toHaveBeenCalled();
    expect(posthog.capture).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(document.cookie).not.toContain("ph_");
  });

  it("still loads Ahrefs while analytics is on", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    startAnalytics();
    await idle();
    expect(ahrefsScripts()).toHaveLength(1);
    expect(ahrefsScripts()[0]?.getAttribute("data-key")).toBe(
      "j/U02GSMOQ3sXSG4XtOwPA",
    );
  });
});

describe("with NEXT_PUBLIC_POSTHOG_KEY", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", KEY);
  });

  it("initializes PostHog through the proxy once the browser is idle", async () => {
    startAnalytics();
    expect(imported.count).toBe(0);
    await idle();

    expect(imported.count).toBe(1);
    expect(initPosthog).toHaveBeenCalledTimes(1);
    expect(initPosthog).toHaveBeenCalledWith(KEY, "/ingest");
    expect(posthog.opt_in_capturing).toHaveBeenCalled();
    expect(ahrefsScripts()).toHaveLength(1);
  });

  it("sends events tracked before posthog-js loaded", async () => {
    startAnalytics();
    track("detail_viewed", { kind: "project", id: "p1", title: "Demo" });
    await idle();
    expect(posthog.capture).toHaveBeenCalledWith("detail_viewed", {
      kind: "project",
      id: "p1",
      title: "Demo",
    });
  });

  it("turns outbound link clicks into events", async () => {
    startAnalytics();
    await idle();
    document.body.innerHTML =
      '<a href="https://www.linkedin.com/in/someone?trk=1"><span>in</span></a>';
    document
      .querySelector("span")
      ?.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true }),
      );
    expect(posthog.capture).toHaveBeenCalledWith("outbound_link_clicked", {
      destination: "linkedin",
      host: "www.linkedin.com",
      url: "https://www.linkedin.com/in/someone",
    });
  });

  it("does nothing with Global Privacy Control", async () => {
    setGlobalPrivacyControl(true);
    startAnalytics();
    track("email_clicked", {});
    await idle();
    expect(initPosthog).not.toHaveBeenCalled();
    expect(posthog.capture).not.toHaveBeenCalled();
    expect(ahrefsScripts()).toHaveLength(0);
  });

  it("clears PostHog's cookie and storage left from an earlier visit", () => {
    setConsent("denied");
    writeCookie(`ph_${KEY}_posthog=%7B%7D; Path=/`);
    localStorage.setItem(`ph_${KEY}_posthog`, "{}");
    localStorage.setItem("unrelated", "1");
    startAnalytics();
    expect(document.cookie).not.toContain(`ph_${KEY}_posthog`);
    expect(localStorage.getItem(`ph_${KEY}_posthog`)).toBeNull();
    expect(localStorage.getItem("unrelated")).toBe("1");
  });

  it("opts out and clears storage when turned off", async () => {
    startAnalytics();
    await idle();
    writeCookie(`ph_${KEY}_posthog=%7B%7D; Path=/`);
    localStorage.setItem(`ph_${KEY}_posthog`, "{}");

    setConsent("denied");
    expect(posthog.opt_out_capturing).toHaveBeenCalled();
    expect(document.cookie).not.toContain(`ph_${KEY}_posthog`);
    expect(localStorage.getItem(`ph_${KEY}_posthog`)).toBeNull();

    track("email_clicked", {});
    expect(posthog.capture).not.toHaveBeenCalled();
  });
});
