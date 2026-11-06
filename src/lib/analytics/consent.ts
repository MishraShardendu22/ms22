import {
  CONSENT_COOKIE,
  CONSENT_MAX_AGE_SECONDS,
  COOKIE_PROBE,
} from "./config";

/**
 * The visitor's analytics choice, with the same rules as the docs, design
 * and dashboard sites. Analytics is on by default and off when the browser
 * sends Global Privacy Control; "Analytics settings" turns it off or on.
 * The choice lives in a first-party cookie on the widest domain the browser
 * accepts (mishrashardendu22.is-a.dev in production), so all of those sites
 * share it. The cookie is written only when the visitor chooses and holds
 * nothing but the choice.
 */
export type AnalyticsConsent = "granted" | "denied";

export function parseConsent(
  value: string | null | undefined,
): AnalyticsConsent | null {
  return value === "granted" || value === "denied" ? value : null;
}

/** The choice in a document.cookie string. */
export function readConsentFromCookies(
  cookieString: string,
): AnalyticsConsent | null {
  const prefix = `${CONSENT_COOKIE}=`;
  for (const part of cookieString.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return parseConsent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

/** A stored choice wins; with none, on unless Global Privacy Control. */
export function effectiveConsent(
  stored: AnalyticsConsent | null,
  globalPrivacyControl: boolean,
): AnalyticsConsent {
  return stored ?? (globalPrivacyControl ? "denied" : "granted");
}

export function serializeConsentCookie(
  consent: AnalyticsConsent,
  { secure, domain }: { secure: boolean; domain?: string | null },
): string {
  return [
    `${CONSENT_COOKIE}=${consent}`,
    "Path=/",
    ...(domain ? [`Domain=${domain}`] : []),
    `Max-Age=${CONSENT_MAX_AGE_SECONDS}`,
    "SameSite=Lax",
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}

export function getStoredConsent(): AnalyticsConsent | null {
  if (typeof document === "undefined") return null;
  return readConsentFromCookies(document.cookie);
}

/** Whether the browser sends Global Privacy Control, a legal opt-out signal. */
export function hasGlobalPrivacyControl(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    (navigator as Navigator & { globalPrivacyControl?: boolean })
      .globalPrivacyControl === true
  );
}

/** The choice in effect in this browser; null only outside a browser. */
export function getConsent(): AnalyticsConsent | null {
  if (typeof document === "undefined") return null;
  return effectiveConsent(getStoredConsent(), hasGlobalPrivacyControl());
}

/**
 * Domains a cookie could be set on for this host, widest first. The host
 * itself is last: a Domain cookie on it still reaches its subdomains, which
 * a host-only cookie would not. Empty for localhost and IP addresses.
 */
export function cookieDomainCandidates(hostname: string): string[] {
  if (
    !hostname.includes(".") ||
    hostname.includes(":") ||
    /^[\d.]+$/.test(hostname)
  ) {
    return [];
  }
  const labels = hostname.split(".");
  const candidates: string[] = [];
  for (let i = labels.length - 2; i >= 0; i--) {
    candidates.push(labels.slice(i).join("."));
  }
  return candidates;
}

/**
 * The widest domain the browser keeps a cookie on. Browsers refuse public
 * suffixes such as is-a.dev or vercel.app, so a probe cookie finds the
 * first one they accept: mishrashardendu22.is-a.dev for this site and for
 * docs.mishrashardendu22.is-a.dev alike. Null means host-only.
 */
export function sharedCookieDomain(
  hostname: string = window.location.hostname,
  doc: Pick<Document, "cookie"> = document,
): string | null {
  for (const domain of cookieDomainCandidates(hostname)) {
    doc.cookie = `${COOKIE_PROBE}=1; Path=/; Domain=${domain}; SameSite=Lax`;
    if (doc.cookie.includes(`${COOKIE_PROBE}=1`)) {
      doc.cookie = `${COOKIE_PROBE}=; Path=/; Domain=${domain}; Max-Age=0`;
      return domain;
    }
  }
  return null;
}

type ConsentListener = (consent: AnalyticsConsent) => void;
const consentListeners = new Set<ConsentListener>();

/** Stores a choice and tells the analytics client and the settings control. */
export function setConsent(consent: AnalyticsConsent): void {
  if (typeof document !== "undefined") {
    const domain = sharedCookieDomain();
    if (domain) {
      // A host-only cookie would shadow the shared one.
      // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not in every browser this site supports
      document.cookie = `${CONSENT_COOKIE}=; Path=/; Max-Age=0`;
    }
    // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not in every browser this site supports
    document.cookie = serializeConsentCookie(consent, {
      secure: window.location.protocol === "https:",
      domain,
    });
  }
  for (const listener of consentListeners) listener(consent);
}

export function subscribeConsent(listener: ConsentListener): () => void {
  consentListeners.add(listener);
  return () => {
    consentListeners.delete(listener);
  };
}
