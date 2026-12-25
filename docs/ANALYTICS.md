# Analytics

What this site measures, how a visitor turns it off, and how the owner switches PostHog on. The visitor-facing summary is the [privacy page](../src/app/privacy/page.tsx) at `/privacy`.

The rules match the Holdfast dashboard, docs and design sites (`docs/ANALYTICS.md` in `MishraShardendu22/github-backup-automation-system`), so one PostHog project shows what visitors do on every site.

## Overview

| Tool                                    | Loads when                                                                             | What it sends                                                                                  |
| :-------------------------------------- | :------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------- |
| PostHog (product analytics)             | `NEXT_PUBLIC_POSTHOG_KEY` was set at build time **and** analytics is on in the browser | Page views, page leaves, clicks (autocapture), dead clicks, web vitals, the named events below |
| Ahrefs Web Analytics                    | Analytics is on in the browser (key or not)                                            | Page views, referrer, browser, country                                                         |
| Vercel Web Analytics and Speed Insights | Always, on Vercel                                                                      | Cookieless page views and page speed; unchanged by the setting                                 |

Without `NEXT_PUBLIC_POSTHOG_KEY` nothing from PostHog loads or is requested: `posthog-js` is never imported, `/ingest` answers 404, no `ph_` cookie is written and the click listener is not attached.

### Where the code is

| File                                                  | Job                                                                                            |
| :---------------------------------------------------- | :--------------------------------------------------------------------------------------------- |
| `src/instrumentation-client.ts`                       | Calls `startAnalytics()` before hydration; it only schedules work                              |
| `src/lib/analytics/config.ts`                         | Hosts, cookie names, Ahrefs key, `analyticsKey()`                                              |
| `src/lib/analytics/consent.ts`                        | The visitor's choice: default, Global Privacy Control, the shared cookie                       |
| `src/lib/analytics/client.ts`                         | Loads Ahrefs and `posthog.ts` when the browser is idle, `track()`, the outbound click listener |
| `src/lib/analytics/posthog.ts`                        | `posthog-js` and its `init` settings; a lazy chunk, never in the first-load JavaScript         |
| `src/lib/analytics/events.ts`                         | The named events and how a link click maps to one                                              |
| `src/lib/analytics/privacy.ts`                        | `before_send`: adds `site`, trims URLs, drops `/review`, `/api` and `/ingest` events           |
| `src/lib/analytics/ingestProxy.ts`, `src/app/ingest/` | The `/ingest` reverse proxy: which requests and headers pass                                   |
| `src/component/Analytics/AnalyticsSettings.tsx`       | "Analytics settings" in the footer and on `/privacy`                                           |
| `src/component/Analytics/TrackDetailView.tsx`         | Sends `detail_viewed` from a detail page                                                       |
| `next.config.ts`                                      | With the key: keeps the trailing slash of `/ingest/e/` and removes it from every other path    |

## Consent

- On by default: a first visit shows no banner.
- Off when the browser sends Global Privacy Control (`navigator.globalPrivacyControl`). Do Not Track is not treated as a choice (`respect_dnt: false`), as on the other sites.
- "Analytics settings" in the footer shows the state and one button, _Turn off analytics_ or _Turn on analytics_. The same control is on `/privacy`, which the sidebar and the mobile menu link from every page.
- The choice is stored in the cookie `holdfast_analytics_consent` (`granted` or `denied`, 180 days) on the widest domain the browser accepts. A probe cookie (`holdfast_cookie_probe`) finds it: `mishrashardendu22.dev` in production, so the Holdfast sites under it share one choice. On `localhost` it is host-only. The blog loads Ahrefs on its own and does not read the cookie.
- The cookie's earlier name was `ghb_analytics_consent`. A choice under it counts when there is none under the current name. The next choice deletes it, and a `denied` is written under both names, as on the Holdfast sites. Remove `LEGACY_CONSENT_COOKIE` when those sites do.
- A stored choice wins over Global Privacy Control, so a visitor who turns analytics on in a GPC browser gets it.
- Turning it off opts `posthog-js` out and deletes its `ph_<key>_posthog` cookie, its local and session storage and its own `__ph_opt_in_out_<key>` note. A page load with analytics off deletes them too, which covers a choice made on a Holdfast site; in a tab that is already open, `before_send` reads the cookie and drops every event. Nothing waits in a queue (`request_batching: false`), so nothing is sent after the choice. Ahrefs cannot be unloaded: it keeps counting, also across in-site links, until the document is reloaded.
- The choice is read again when the idle callback runs and when the `posthog-js` chunk has loaded, so turning analytics off in the first seconds of a visit also works.

## What PostHog receives

- `api_host` is `/ingest` on this origin. `src/app/ingest` sends `/ingest/static/*` and `/ingest/array/<key>/config` to `us-assets.i.posthog.com` and events (`/e/`, `/i/v0/e/`) to `us.i.posthog.com`; everything else is a 404. `ui_host` is `https://us.posthog.com`. `skipTrailingSlashRedirect` is on so `/ingest/e/` is not redirected; a redirect rule removes the trailing slash from every other path as Next.js does by default.
- The proxy forwards an allowlist of headers (content type and encoding, language, user agent, origin, `X-Forwarded-For` for the location) and never `Cookie`, `Authorization` or `Referer`. PostHog's own guide uses a rewrite in `next.config.ts`; that would send PostHog the owner's `/review` login cookie. A PostHog feature with requests of its own (feature flags, surveys, session replay) needs its path added in `ingestProxy.ts`.
- Feature flags are off (`advanced_disable_feature_flags`): the site has none, and `posthog-js` would post the untrimmed landing address to `/flags/`, past `before_send`, every few minutes and also after an opt-out.
- PostHog gets nothing from `/review`, the owner's private page: analytics does not start on a visit that begins there, `track()` does nothing there, `before_send` drops `posthog-js`' own events after a move there from another page and removes the page from later events (`$prev_pageview_*`), and the class `ph-no-capture` covers clicks that `posthog-js` reports only after the page has changed. Vercel counts `/review` as a page view, and so can Ahrefs once it has loaded on another page; neither sees what the page shows.
- `person_profiles: "identified_only"`: the site never calls `identify`, so visits stay anonymous.
- `capture_pageview: "history_change"`: a page view on the first load and on every App Router navigation.
- Autocapture for clicks and form submits, dead clicks, page leaves and web vitals.
- No session replay (`disable_session_recording: true`) and no heatmaps (`capture_heatmaps: false`), like the dashboard's public pages.
- Every event carries `site: "personal"`.
- Every URL property (`$current_url`, `$referrer`, `$initial_current_url`, ...) keeps its path, `utm_*` tags and this site's page numbers (`page`, `projectsPage`, ...). Anything else, such as `secret=` on `/api/skills/revalidate`, is removed before sending, also from clicked links and web vitals, together with the ad click IDs (`gclid`, `fbclid`, ...) and search words (`ph_keyword`) that `posthog-js` copies out of URLs.
- Events on `/review`, `/api/*` and `/ingest/*` are dropped.

## Events

| Event                    | When                                                                                                                                             | Properties                                                                                                                                                                                                   |
| :----------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `outbound_link_clicked`  | A click on a link to another host                                                                                                                | `destination` (`github`, `linkedin`, `x`, `instagram`, `youtube`, `leetcode`, `project_code`, `project_live`, `project_demo`, `own_site`, `other`), `host`, `url` (no query), `project_id` for project links |
| `resume_clicked`         | The resume link (marked `data-analytics-link="resume"`)                                                                                          | `url` (no query)                                                                                                                                                                                             |
| `email_clicked`          | A `mailto:` link, without the address. The click `posthog-js` captures by itself has the link's text, which on `/contact` is the owner's address | none                                                                                                                                                                                                         |
| `contact_form_submitted` | The contact form was sent successfully                                                                                                           | `form` (`default` or `compact`)                                                                                                                                                                              |
| `detail_viewed`          | A project, experience, certificate, volunteer or skill page                                                                                      | `kind`, `id`, `title`                                                                                                                                                                                        |

Links within this site send nothing extra: page views cover them.

### Adding an event

1. Add it to `AnalyticsEvents` in `src/lib/analytics/events.ts`. No property may hold personal data.
2. For a link, prefer a marker: `data-analytics-link` (`resume` or a `project_*` destination) and `data-analytics-project`. Otherwise call `track()` from a client component; it does nothing without the key or with analytics off, so callers never check.
3. Add a test in `tests/lib/analytics/` and a row to the table above.

## Owner setup

1. In PostHog Cloud US, project 645755 (the project the other sites use): _Project settings_ → _General_, copy the project API key (`phc_...`). It is public by design and can only send data.
2. In the Vercel project `ms22`: _Settings_ → _Environment Variables_, add `NEXT_PUBLIC_POSTHOG_KEY` for **Production** only, so preview and local builds stay out of the data.
3. Redeploy production. The key is read at build time; a running deployment keeps the bundle it was built with.
4. In PostHog, _Project settings_ → _Authorized URLs_: add `https://mishrashardendu22.dev`. PostHog receives each visitor's IP address; turn on _Discard client IP data_ in the project settings if it should not keep it, and check afterwards whether locations still arrive.
5. Leave `NEXT_PUBLIC_POSTHOG_HOST` unset. It overrides `api_host` (default `/ingest`) and is only for testing against another host.

Filter insights on `site = personal` to see this site alone.

## Tests

- `tests/lib/analytics/consent.test.ts`: default on, GPC off, stored choice wins, cookie format, the earlier cookie name, shared domain choice with the probe, host-only on localhost.
- `tests/lib/analytics/client.test.ts`: no key means no import, no init, no request and no `ph_` cookie; idle initialization through `/ingest`; queued events; outbound clicks; GPC; turning it off before or while `posthog-js` loads, and clearing PostHog's storage; nothing on `/review`.
- `tests/lib/analytics/posthog-config.test.ts`: the `posthog.init` settings.
- `tests/lib/analytics/privacy.test.ts`: query stripping, excluded paths, `site`.
- `tests/lib/analytics/ingestProxy.test.ts`: which requests pass, no cookie forwarded, inert answers, the body limit.
- `tests/lib/analytics/events.test.ts`: link click to event mapping.
- `e2e/analytics.spec.ts` (Playwright, against `pnpm build && pnpm start`): without the key, no request to `/ingest`; with a test key at build time, requests after idle, none with GPC, none from `/review`, none after turning it off, and no query value of the landing address in anything that is sent. PostHog is stubbed; nothing leaves the machine.

```bash
pnpm build && pnpm exec playwright test e2e/analytics.spec.ts
NEXT_PUBLIC_POSTHOG_KEY=phc_test pnpm build && NEXT_PUBLIC_POSTHOG_KEY=phc_test pnpm exec playwright test e2e/analytics.spec.ts
```
