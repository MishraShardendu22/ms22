import path from "node:path";
import { expect, type Page, test } from "@playwright/test";

// Analytics against a production build (docs/ANALYTICS.md#tests). Run it
// once as built (no key) and once with NEXT_PUBLIC_POSTHOG_KEY set for both
// `pnpm build` and the test run. PostHog and Ahrefs are stubbed here, so no
// request leaves the machine.

const hasKey = Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim());

// Longer than the idle timeout (4 s) that starts posthog-js and Ahrefs.
const QUIET_MS = 6_000;

// Several idle waits in one test, also on a busy machine.
test.describe.configure({ timeout: 90_000 });

interface Recorded {
  ingest: string[];
  posthogHosts: string[];
  ahrefs: string[];
}

async function record(page: Page): Promise<Recorded> {
  // posthog-js sends no event from a browser that says it is automated or
  // names the brand "HeadlessChrome".
  await page.addInitScript(() => {
    for (const [name, value] of [
      ["webdriver", false],
      ["userAgentData", undefined],
    ] as const) {
      Object.defineProperty(Navigator.prototype, name, {
        configurable: true,
        get: () => value,
      });
    }
  });
  const recorded: Recorded = { ingest: [], posthogHosts: [], ahrefs: [] };
  await page.route("**/ingest/**", (route) => {
    const url = route.request().url();
    recorded.ingest.push(url);
    // The extensions PostHog serves (web vitals, dead clicks) are also in the
    // package, and clicks are captured only once the project's config allows it.
    const script = /\/static\/.*?([a-z-]+\.js)/.exec(url)?.[1];
    if (script) {
      return route.fulfill({
        path: path.join("node_modules/posthog-js/dist", script),
      });
    }
    return route.fulfill({
      json: { autocapture_opt_out: false, captureDeadClicks: true },
    });
  });
  await page.route(/\.posthog\.com\//, (route) => {
    recorded.posthogHosts.push(route.request().url());
    return route.abort();
  });
  await page.route("https://analytics.ahrefs.com/**", (route) => {
    recorded.ahrefs.push(route.request().url());
    return route.fulfill({
      status: 200,
      contentType: "text/javascript",
      body: "",
    });
  });
  return recorded;
}

/**
 * The text of everything the page sends to /ingest. It is read inside the
 * page, because Playwright does not see the Blob bodies posthog-js sends.
 */
async function recordBodies(page: Page): Promise<string[]> {
  const sent: string[] = [];
  await page.exposeFunction("recordSent", (text: string) => sent.push(text));
  await page.addInitScript(() => {
    const report = async (url: unknown, body: unknown) => {
      if (!String(url).includes("/ingest/") || !body) return;
      const blob = await new Response(body as BodyInit).blob();
      const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
      const plain =
        head[0] === 0x1f && head[1] === 0x8b
          ? blob.stream().pipeThrough(new DecompressionStream("gzip"))
          : blob;
      const text = await new Response(plain).text();
      (window as unknown as { recordSent(text: string): void }).recordSent(
        text,
      );
    };
    const { fetch } = window;
    window.fetch = (input, init) => {
      void report(input instanceof Request ? input.url : input, init?.body);
      return fetch(input, init);
    };
    const beacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url, body) => {
      void report(url, body);
      return beacon(url, body);
    };
  });
  return sent;
}

async function posthogCookies(page: Page): Promise<string[]> {
  const cookies = await page.context().cookies();
  return cookies.map((c) => c.name).filter((name) => name.startsWith("ph_"));
}

async function openSettings(page: Page) {
  await page
    .getByRole("button", { name: "Analytics settings" })
    .filter({ visible: true })
    .first()
    .click();
  return page.getByRole("status").filter({ hasText: "Analytics is turned" });
}

async function settle(page: Page) {
  await page.waitForLoadState("load");
  await page.waitForTimeout(QUIET_MS);
}

test.describe("analytics without a PostHog key", () => {
  test.skip(hasKey, "this build has NEXT_PUBLIC_POSTHOG_KEY");

  test("nothing is requested from PostHog", async ({ page }) => {
    const recorded = await record(page);
    await page.goto("/");
    await settle(page);

    expect(recorded.ingest, "requests to /ingest").toEqual([]);
    expect(recorded.posthogHosts, "requests to PostHog").toEqual([]);
    expect(await posthogCookies(page)).toEqual([]);
    // Ahrefs is under the same choice and does not need the key.
    expect(recorded.ahrefs.length).toBeGreaterThan(0);
  });
});

test.describe("analytics with a PostHog key", () => {
  test.skip(!hasKey, "build and run with NEXT_PUBLIC_POSTHOG_KEY set");

  test("posthog-js starts after idle and sends through /ingest", async ({
    page,
  }) => {
    const recorded = await record(page);
    await page.goto("/");
    await expect
      .poll(() => recorded.ingest.length, { timeout: 30_000 })
      .toBeGreaterThan(0);
    expect(recorded.posthogHosts, "requests straight to PostHog").toEqual([]);
    expect(recorded.ahrefs.length).toBeGreaterThan(0);
  });

  test("no query value of the landing address is sent", async ({ page }) => {
    const recorded = await record(page);
    const sent = await recordBodies(page);
    await page.goto(
      "/contact?secret=QVALUE1&fbclid=QVALUE2&gclid=QVALUE3&utm_source=kept",
      { referer: "https://www.google.com/search?q=QVALUE4" },
    );
    await expect
      .poll(() => sent.join("\n"), { timeout: 30_000 })
      .toContain("$pageview");
    // A click, web vitals and the page leave come from posthog-js itself.
    await page.evaluate(() => {
      const link = document.createElement("a");
      link.href = "/contact?token=QVALUE5";
      link.addEventListener("click", (event) => event.preventDefault());
      link.setAttribute("src", "/x?token=QVALUE6");
      link.textContent = "test link";
      document.querySelector("main, body")?.append(link);
      link.click();
    });
    await settle(page);
    const events = sent.join("\n");
    expect(events).toContain("$autocapture");
    expect(events).toContain("$web_vitals");
    expect(events).toContain('"utm_source":"kept"');
    expect(events).not.toContain("QVALUE");
    expect(recorded.ingest.filter((url) => url.includes("/flags"))).toEqual([]);
    expect(await posthogCookies(page)).toEqual(["ph_phc_test_posthog"]);
  });

  test("turning analytics off before it has started sends nothing", async ({
    page,
  }) => {
    const recorded = await record(page);
    // Hold the idle callbacks back until the choice is made.
    await page.addInitScript(() => {
      const idle = window.requestIdleCallback.bind(window);
      window.requestIdleCallback = (callback) => {
        const wait = () => {
          if (document.cookie.includes("_analytics_consent=denied")) {
            idle(callback);
          } else {
            setTimeout(wait, 50);
          }
        };
        wait();
        return 0;
      };
    });
    await page.goto("/privacy");
    await page.getByRole("button", { name: "Turn off analytics" }).click();
    await expect(page.getByRole("status")).toContainText("turned off");
    await settle(page);
    expect(recorded.ingest, "requests to /ingest").toEqual([]);
    expect(recorded.ahrefs, "requests to Ahrefs").toEqual([]);
  });

  test("nothing is sent from the owner's /review page", async ({ page }) => {
    const recorded = await record(page);
    const sent = await recordBodies(page);
    await page.goto("/review");
    await settle(page);
    expect(recorded.ingest, "requests to /ingest").toEqual([]);
    expect(recorded.ahrefs, "requests to Ahrefs").toEqual([]);

    // Reached from another page, with posthog-js already running.
    await page.goto("/privacy");
    await expect
      .poll(() => sent.join("\n"), { timeout: 30_000 })
      .toContain("$pageview");
    await page.evaluate(() => {
      document.querySelector<HTMLAnchorElement>('a[href="/review"]')?.click();
    });
    await page.waitForURL("**/review");
    await page.getByRole("heading").first().click();
    await page.evaluate(() => {
      document.querySelector<HTMLAnchorElement>('a[href="/links"]')?.click();
    });
    await page.waitForURL("**/links");
    await expect
      .poll(() => sent.join("\n"), { timeout: 30_000 })
      .toMatch(/"\$pathname":"\/links"/);
    await settle(page);
    const events = sent.join("\n");
    expect(events).toContain('"site":"personal"');
    expect(events).not.toMatch(/"\$[a-z_]+":"[^"]*\/review/);
  });

  test("turning analytics off stops it on the next page load", async ({
    page,
  }) => {
    const recorded = await record(page);
    await page.goto("/privacy");
    const status = page.getByRole("status").filter({
      hasText: "Analytics is turned",
    });
    await expect(status).toContainText("turned on");
    await expect
      .poll(() => recorded.ingest.some((url) => /\/e\/(\?|$)/.test(url)), {
        timeout: 30_000,
      })
      .toBe(true);
    await page.getByRole("button", { name: "Turn off analytics" }).click();
    await expect(status).toContainText("turned off");
    const atChoice = recorded.ingest.length;
    expect(await posthogCookies(page)).toEqual([]);
    await settle(page);
    expect(recorded.ingest.slice(atChoice), "requests after it").toEqual([]);

    const consent = (await page.context().cookies()).find(
      (c) => c.name === "holdfast_analytics_consent",
    );
    expect(consent?.value).toBe("denied");

    await page.goto("/");
    const reload = recorded.ingest.length;
    await settle(page);
    expect(recorded.ingest.slice(reload), "requests after reload").toEqual([]);
    expect(await posthogCookies(page)).toEqual([]);
    await expect(await openSettings(page)).toContainText("turned off");
  });
});

test.describe("with Global Privacy Control", () => {
  test("nothing is sent and the setting says off", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "globalPrivacyControl", {
        configurable: true,
        get: () => true,
      });
    });
    const recorded = await record(page);
    await page.goto("/");
    await settle(page);

    expect(recorded.ingest, "requests to /ingest").toEqual([]);
    expect(recorded.posthogHosts, "requests to PostHog").toEqual([]);
    expect(recorded.ahrefs, "requests to Ahrefs").toEqual([]);
    expect(await posthogCookies(page)).toEqual([]);
    await expect(await openSettings(page)).toContainText("turned off");
  });
});
