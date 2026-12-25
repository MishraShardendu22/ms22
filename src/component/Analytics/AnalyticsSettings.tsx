"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { analyticsKey } from "@/lib/analytics/config";
import {
  type AnalyticsConsent,
  getConsent,
  setConsent,
  subscribeConsent,
} from "@/lib/analytics/consent";

interface AnalyticsSettingsProps {
  /** Show the panel without a click (the privacy page). */
  defaultOpen?: boolean;
  className?: string;
}

/**
 * "Analytics settings": shows whether analytics is on in this browser and
 * turns it off or on for this site and the Holdfast sites. Analytics
 * is on by default, so nothing asks on a first visit.
 */
export function AnalyticsSettings({
  defaultOpen = false,
  className = "",
}: AnalyticsSettingsProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [choice, setChoice] = useState<AnalyticsConsent | null>(null);
  const [turnedOffHere, setTurnedOffHere] = useState(false);
  const panelId = useId();
  const recorded = analyticsKey()
    ? "PostHog and Ahrefs record which pages you view and which links you click on this site, with your browser and approximate location."
    : "Ahrefs counts which pages you view on this site, with your browser and country.";

  useEffect(() => {
    setChoice(getConsent());
    return subscribeConsent(setChoice);
  }, []);

  const on = choice === "granted";
  const choose = (consent: AnalyticsConsent) => {
    setConsent(consent);
    setTurnedOffHere(consent === "denied");
  };

  return (
    // ph-no-capture: turning analytics off is not itself recorded.
    <div className={`ph-no-capture ${className}`}>
      {!defaultOpen && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className="text-sm sm:text-base text-[#8e8374] hover:text-[#d9a55b] underline-offset-4 hover:underline transition-colors"
        >
          Analytics settings
        </button>
      )}
      {open && (
        <div
          id={panelId}
          className="mt-3 max-w-xl rounded-xl border border-[#2f2923] bg-[#161311]/80 p-4 text-sm text-[#b9ae9d] space-y-3"
        >
          <p>
            {recorded} Analytics is on unless you turn it off, and off if your
            browser sends Global Privacy Control.
            {/* Open from the start only on /privacy itself. */}
            {!defaultOpen && (
              <>
                {" "}
                <Link
                  href="/privacy"
                  className="text-[#d9a55b] underline-offset-4 hover:underline"
                >
                  Privacy details
                </Link>
              </>
            )}
          </p>
          {/* The choice is read in the browser; the server cannot know it. */}
          {choice && (
            <>
              <p role="status" className="text-[#f3ebdd]">
                Analytics is turned {on ? "on" : "off"} in this browser for this
                site and the Holdfast sites.
                {turnedOffHere &&
                  " Ahrefs stops when you reload this page or come back later."}
              </p>
              <button
                type="button"
                onClick={() => choose(on ? "denied" : "granted")}
                className="px-3 py-1.5 rounded-md border border-[#d9a55b]/40 text-[#d9a55b] hover:bg-[#d9a55b]/10 transition-colors"
              >
                {on ? "Turn off analytics" : "Turn on analytics"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
