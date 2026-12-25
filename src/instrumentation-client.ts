// Runs in the browser before the site hydrates. It only schedules work:
// Ahrefs and, with NEXT_PUBLIC_POSTHOG_KEY set at build time, posthog-js
// load when the browser is idle and analytics is on. See
// src/lib/analytics/client.ts and docs/ANALYTICS.md.
import { startAnalytics } from "@/lib/analytics/client";

startAnalytics();
