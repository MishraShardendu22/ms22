import { proxyIngest } from "@/lib/analytics/ingestProxy";

// posthog-js talks to this site only; see src/lib/analytics/ingestProxy.ts.
export const dynamic = "force-dynamic";

export const GET = proxyIngest;
export const POST = proxyIngest;
