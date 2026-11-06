import { expect, type Page, test } from "@playwright/test";

// Analytics against a production build (docs/ANALYTICS.md#tests). Run it
// once as built (no key) and once with NEXT_PUBLIC_POSTHOG_KEY set for both
// `pnpm build` and the test run. PostHog and Ahrefs are stubbed here, so no
// request leaves the machine.

const hasKey = Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim());

// Longer than the idle timeout (4 s) that starts posthog-js and Ahrefs.
const QUIET_MS = 6_000;

interface Recorded {
  ingest: string[];
  posthogHosts: string[];
  ahrefs: string[];
}

async function record(page: Page): Promise<Recorded> {
  const recorded: Recorded = { ingest: [], posthogHosts: [], ahrefs: [] };
  await page.route("**/ingest/**", (route) => {
    recorded.ingest.push(route.request().url());
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "{}",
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
      .poll(() => recorded.ingest.length, { timeout: 15_000 })
      .toBeGreaterThan(0);
    expect(recorded.posthogHosts, "requests straight to PostHog").toEqual([]);
    expect(recorded.ahrefs.length).toBeGreaterThan(0);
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
    await page.getByRole("button", { name: "Turn off analytics" }).click();
    await expect(status).toContainText("turned off");

    const consent = (await page.context().cookies()).find(
      (c) => c.name === "ghb_analytics_consent",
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
