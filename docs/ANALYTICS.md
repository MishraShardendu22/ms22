# Analytics

What this site measures, how a visitor turns it off, and how the owner switches PostHog on. The visitor-facing summary is the [privacy page](../src/app/privacy/page.tsx) at `/privacy`.

The rules match the GitHub Backup dashboard, docs and design sites (`docs/ANALYTICS.md` in `MishraShardendu22/github-backup-automation-system`), so one PostHog project shows what visitors do on every site.

## Overview

| Tool | Loads when | What it sends |
| :--- | :--- | :--- |
| PostHog (product analytics) | `NEXT_PUBLIC_POSTHOG_KEY` was set at build time **and** analytics is on in the browser | Page views, page leaves, clicks (autocapture), dead clicks, web vitals, the named events below |
| Ahrefs Web Analytics | Analytics is on in the browser (key or not) | Page views, referrer, browser, country |
| Vercel Web Analytics and Speed Insights | Always, on Vercel | Cookieless page views and page speed; unchanged by the setting |

Without `NEXT_PUBLIC_POSTHOG_KEY` nothing from PostHog loads or is requested: `posthog-js` is never imported, `/ingest` has no rewrite, no `ph_` cookie is written and the click listener is not attached.

### Where the code is

| File | Job |
| :--- | :--- |
| `src/instrumentation-client.ts` | Calls `startAnalytics()` before hydration; it only schedules work |
| `src/lib/analytics/config.ts` | Hosts, cookie names, Ahrefs key, `analyticsKey()` |
| `src/lib/analytics/consent.ts` | The visitor's choice: default, Global Privacy Control, the shared cookie |
| `src/lib/analytics/client.ts` | Loads Ahrefs and `posthog.ts` when the browser is idle, `track()`, the outbound click listener |
| `src/lib/analytics/posthog.ts` | `posthog-js` and its `init` settings; a lazy chunk, never in the first-load JavaScript |
| `src/lib/analytics/events.ts` | The named events and how a link click maps to one |
| `src/lib/analytics/privacy.ts` | `before_send`: adds `site`, trims URLs, drops `/api` and `/ingest` events |
| `src/component/Analytics/AnalyticsSettings.tsx` | "Analytics settings" in the footer and on `/privacy` |
| `src/component/Analytics/TrackDetailView.tsx` | Sends `detail_viewed` from a detail page |
| `next.config.ts` | The `/ingest` reverse proxy, only with the key |

## Consent

- On by default: a first visit shows no banner.
- Off when the browser sends Global Privacy Control (`navigator.globalPrivacyControl`). Do Not Track is not treated as a choice (`respect_dnt: false`), as on the other sites.
- "Analytics settings" in the footer shows the state and one button, *Turn off analytics* or *Turn on analytics*. The same control is on `/privacy`.
- The choice is stored in the cookie `ghb_analytics_consent` (`granted` or `denied`, 180 days) on the widest domain the browser accepts. A probe cookie (`ghb_cookie_probe`) finds it: browsers refuse the public suffix `is-a.dev`, so the cookie lands on `mishrashardendu22.is-a.dev` and every site under it shares one choice. On `localhost` it is host-only.
- A stored choice wins over Global Privacy Control, so a visitor who turns analytics on in a GPC browser gets it.
- Turning it off opts `posthog-js` out and deletes its `ph_<key>_posthog` cookie and local storage. A page load with analytics off deletes them too, which covers a choice made on another of the owner's sites. Ahrefs cannot be unloaded from the current page; it does not load again from the next page.

## What PostHog receives

- `api_host` is `/ingest` on this origin; `next.config.ts` rewrites `/ingest/static/*` and `/ingest/array/*` to `us-assets.i.posthog.com` and the rest to `us.i.posthog.com`. `ui_host` is `https://us.posthog.com`. `skipTrailingSlashRedirect` is on so `/ingest/e/` is not redirected; a redirect rule removes the trailing slash from every other path as Next.js does by default. This site has no sign-in, so the rewrite forwarding the browser's cookies sends PostHog nothing but its own and the consent cookie.
- `person_profiles: "identified_only"`: the site never calls `identify`, so visits stay anonymous.
- `capture_pageview: "history_change"`: a page view on the first load and on every App Router navigation.
- Autocapture for clicks and form submits, dead clicks, page leaves and web vitals.
- No session replay (`disable_session_recording: true`) and no heatmaps (`capture_heatmaps: false`), like the dashboard's public pages.
- Every event carries `site: "personal"`.
- Every URL property (`$current_url`, `$referrer`, `$initial_current_url`, ...) keeps its path, `utm_*` tags and this site's page numbers (`page`, `projectsPage`, ...). Anything else, such as `secret=` on `/api/skills/revalidate`, is removed before sending.
- Events on `/api/*` and `/ingest/*` are dropped.

## Events

| Event | When | Properties |
| :--- | :--- | :--- |
| `outbound_link_clicked` | A click on a link to another host | `destination` (`github`, `linkedin`, `x`, `instagram`, `youtube`, `leetcode`, `project_code`, `project_live`, `project_demo`, `own_site`, `other`), `host`, `url` (no query), `project_id` for project links |
| `resume_clicked` | The resume link (marked `data-analytics-link="resume"`) | `url` (no query) |
| `email_clicked` | A `mailto:` link; the address is not sent | none |
| `contact_form_submitted` | The contact form was sent successfully | `form` (`default` or `compact`) |
| `detail_viewed` | A project, experience, certificate, volunteer or skill page | `kind`, `id`, `title` |

Links within this site send nothing extra: page views cover them.

### Adding an event

1. Add it to `AnalyticsEvents` in `src/lib/analytics/events.ts`. No property may hold personal data.
2. For a link, prefer a marker: `data-analytics-link` (`resume` or a `project_*` destination) and `data-analytics-project`. Otherwise call `track()` from a client component; it does nothing without the key or with analytics off, so callers never check.
3. Add a test in `tests/lib/analytics/` and a row to the table above.

## Owner setup

1. In PostHog Cloud US, project 645755 (the project the other sites use): *Project settings* → *General*, copy the project API key (`phc_...`). It is public by design and can only send data.
2. In the Vercel project `ms22`: *Settings* → *Environment Variables*, add `NEXT_PUBLIC_POSTHOG_KEY` for **Production** only, so preview and local builds stay out of the data.
3. Redeploy production. The key is read at build time; a running deployment keeps the bundle it was built with.
4. In PostHog, *Project settings* → *Authorized URLs*: add `https://mishrashardendu22.is-a.dev`.
5. Leave `NEXT_PUBLIC_POSTHOG_HOST` unset. It overrides `api_host` (default `/ingest`) and is only for testing against another host.

Filter insights on `site = personal` to see this site alone.

## Tests

- `tests/lib/analytics/consent.test.ts`: default on, GPC off, stored choice wins, cookie format, shared domain choice with the probe, host-only on localhost.
- `tests/lib/analytics/client.test.ts`: no key means no import, no init, no request and no `ph_` cookie; idle initialization through `/ingest`; queued events; outbound clicks; GPC; clearing PostHog's storage when turned off.
- `tests/lib/analytics/posthog-config.test.ts`: the `posthog.init` settings.
- `tests/lib/analytics/privacy.test.ts`: query stripping, excluded paths, `site`.
- `tests/lib/analytics/events.test.ts`: link click to event mapping.
- `e2e/analytics.spec.ts` (Playwright, against `pnpm build && pnpm start`): without the key, no request to `/ingest`; with a test key at build time, requests after idle and none with GPC. PostHog is stubbed; nothing leaves the machine.

```bash
pnpm build && pnpm exec playwright test e2e/analytics.spec.ts
NEXT_PUBLIC_POSTHOG_KEY=phc_test pnpm build && NEXT_PUBLIC_POSTHOG_KEY=phc_test pnpm exec playwright test e2e/analytics.spec.ts
```
