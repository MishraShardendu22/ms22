"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/client";
import type { DetailKind } from "@/lib/analytics/events";

/** Sends detail_viewed for a detail page. Renders nothing. */
export function TrackDetailView({
  kind,
  id,
  title,
}: {
  kind: DetailKind;
  id: string;
  title: string;
}) {
  useEffect(() => {
    track("detail_viewed", { kind, id, title });
  }, [kind, id, title]);
  return null;
}
