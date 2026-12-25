// @vitest-environment jsdom
// @vitest-environment-options {"url": "https://mishrashardendu22.dev/"}
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cookieDomainCandidates,
  effectiveConsent,
  getConsent,
  readConsentFromCookies,
  serializeConsentCookie,
  setConsent,
  sharedCookieDomain,
  subscribeConsent,
} from "@/lib/analytics/consent";
import { clearCookies, setGlobalPrivacyControl, writeCookie } from "./browser";

afterEach(() => {
  clearCookies();
  setGlobalPrivacyControl(undefined);
});

describe("consent rules", () => {
  it("is on by default", () => {
    expect(effectiveConsent(null, false)).toBe("granted");
    expect(getConsent()).toBe("granted");
  });

  it("is off when the browser sends Global Privacy Control", () => {
    expect(effectiveConsent(null, true)).toBe("denied");
    setGlobalPrivacyControl(true);
    expect(getConsent()).toBe("denied");
  });

  it("lets a stored choice win over Global Privacy Control", () => {
    expect(effectiveConsent("granted", true)).toBe("granted");
    expect(effectiveConsent("denied", false)).toBe("denied");
  });

  it("reads only valid values of its own cookie", () => {
    expect(
      readConsentFromCookies("a=1; holdfast_analytics_consent=denied"),
    ).toBe("denied");
    expect(
      readConsentFromCookies("holdfast_analytics_consent=maybe"),
    ).toBeNull();
    expect(readConsentFromCookies("x_holdfast_analytics_consent=granted")).toBe(
      null,
    );
  });

  it("serializes the cookie with its domain and lifetime", () => {
    expect(
      serializeConsentCookie("denied", {
        secure: true,
        domain: "mishrashardendu22.dev",
      }),
    ).toBe(
      "holdfast_analytics_consent=denied; Path=/; Domain=mishrashardendu22.dev; Max-Age=15552000; SameSite=Lax; Secure",
    );
    expect(serializeConsentCookie("granted", { secure: false })).toBe(
      "holdfast_analytics_consent=granted; Path=/; Max-Age=15552000; SameSite=Lax",
    );
  });
});

describe("cookie domain", () => {
  it("lists candidates widest first, ending with the host", () => {
    expect(cookieDomainCandidates("mishrashardendu22.dev")).toEqual([
      "mishrashardendu22.dev",
    ]);
    expect(cookieDomainCandidates("ms22-preview.vercel.app")).toEqual([
      "vercel.app",
      "ms22-preview.vercel.app",
    ]);
    expect(cookieDomainCandidates("localhost")).toEqual([]);
    expect(cookieDomainCandidates("127.0.0.1")).toEqual([]);
  });

  it("shares the site's domain and leaves no probe cookie", () => {
    expect(sharedCookieDomain("mishrashardendu22.dev")).toBe(
      "mishrashardendu22.dev",
    );
    expect(document.cookie).not.toContain("holdfast_cookie_probe");
  });

  it("skips a public suffix and stops at the first domain that works", () => {
    // A cookie jar that refuses public suffixes, as browsers do.
    const kept: string[] = [];
    const jar = {
      get cookie() {
        return kept.join("; ");
      },
      set cookie(value: string) {
        const domain = /Domain=([^;]+)/.exec(value)?.[1];
        if (domain === "vercel.app") return;
        const pair = value.split(";")[0] ?? "";
        const name = pair.split("=")[0];
        const others = kept.filter((c) => !c.startsWith(`${name}=`));
        kept.splice(0, kept.length, ...others);
        if (!/Max-Age=0/.test(value)) kept.push(pair);
      },
    };
    expect(sharedCookieDomain("ms22-preview.vercel.app", jar)).toBe(
      "ms22-preview.vercel.app",
    );
    expect(sharedCookieDomain("holdfast.mishrashardendu22.dev", jar)).toBe(
      "mishrashardendu22.dev",
    );
    expect(jar.cookie).toBe("");
  });

  it("is host-only on localhost", () => {
    expect(sharedCookieDomain("localhost")).toBeNull();
  });
});

describe("setConsent", () => {
  it("stores the choice on the shared domain and notifies listeners", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeConsent(listener);
    const writes = vi.spyOn(Document.prototype, "cookie", "set");
    setConsent("denied");
    unsubscribe();

    expect(listener).toHaveBeenCalledWith("denied");
    expect(getConsent()).toBe("denied");
    expect(writes.mock.calls.map(([value]) => value)).toContain(
      "holdfast_analytics_consent=denied; Path=/; Domain=mishrashardendu22.dev; Max-Age=15552000; SameSite=Lax; Secure",
    );
    writes.mockRestore();
  });

  it("replaces an older host-only choice", () => {
    writeCookie("holdfast_analytics_consent=denied; Path=/");
    setConsent("granted");
    expect(document.cookie.match(/holdfast_analytics_consent=/g)).toHaveLength(
      1,
    );
    expect(getConsent()).toBe("granted");
  });

  it("honours a choice made under the cookie's earlier name", () => {
    writeCookie(
      "ghb_analytics_consent=denied; Path=/; Domain=mishrashardendu22.dev",
    );
    expect(getConsent()).toBe("denied");
    writeCookie("holdfast_analytics_consent=granted; Path=/");
    expect(getConsent()).toBe("granted");
  });

  it("writes only a denial under the earlier name", () => {
    setConsent("denied");
    expect(document.cookie).toContain("ghb_analytics_consent=denied");
    setConsent("granted");
    expect(document.cookie).not.toContain("ghb_analytics_consent");
    expect(document.cookie).toContain("holdfast_analytics_consent=granted");
  });
});
