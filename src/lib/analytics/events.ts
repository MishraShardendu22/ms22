import { LEGACY_DOMAIN, PRIMARY_DOMAIN } from "@/static/domains";

/**
 * The named events this site sends (docs/ANALYTICS.md#events). They show
 * what visitors care about on a portfolio: which projects and profiles they
 * open, whether they open the resume, and whether they get in touch.
 * No property holds personal data.
 */

export type LinkDestination =
  | "github"
  | "linkedin"
  | "x"
  | "instagram"
  | "youtube"
  | "leetcode"
  | "project_code"
  | "project_live"
  | "project_demo"
  | "own_site"
  | "other";

export type DetailKind =
  | "project"
  | "experience"
  | "certificate"
  | "volunteer"
  | "skill";

export interface AnalyticsEvents {
  /** A link to another site. url has no query string. */
  outbound_link_clicked: {
    destination: LinkDestination;
    host: string;
    url: string;
    project_id?: string;
  };
  /** The resume link (marked with data-analytics-link="resume"). */
  resume_clicked: { url: string };
  /** A mailto: link. This event has no address. */
  email_clicked: Record<string, never>;
  /** The contact form was sent successfully. */
  contact_form_submitted: { form: "default" | "compact" };
  /** A project, experience, certificate, volunteer or skill page. */
  detail_viewed: { kind: DetailKind; id: string; title: string };
}

export type AnalyticsEventName = keyof AnalyticsEvents;

/** Marks a link: "resume" or a project_* destination. */
export const LINK_ATTRIBUTE = "data-analytics-link";
/** The project a link belongs to. */
export const PROJECT_ATTRIBUTE = "data-analytics-project";

const MARKED_DESTINATIONS = new Set<string>([
  "project_code",
  "project_live",
  "project_demo",
]);

const HOST_DESTINATIONS: Record<string, LinkDestination> = {
  "github.com": "github",
  "linkedin.com": "linkedin",
  "x.com": "x",
  "twitter.com": "x",
  "instagram.com": "instagram",
  "youtube.com": "youtube",
  "youtu.be": "youtube",
  "leetcode.com": "leetcode",
};

const OWN_DOMAINS = [PRIMARY_DOMAIN, LEGACY_DOMAIN, "shardendu.is-a.dev"];

function destinationForHost(host: string): LinkDestination {
  const bare = host.replace(/^www\./, "");
  const known = HOST_DESTINATIONS[bare];
  if (known) return known;
  if (OWN_DOMAINS.some((d) => bare === d || bare.endsWith(`.${d}`))) {
    return "own_site";
  }
  return "other";
}

export type ClickEvent =
  | {
      event: "outbound_link_clicked";
      properties: AnalyticsEvents["outbound_link_clicked"];
    }
  | { event: "resume_clicked"; properties: AnalyticsEvents["resume_clicked"] }
  | { event: "email_clicked"; properties: AnalyticsEvents["email_clicked"] };

/**
 * The event for a click on a link, or null for links within this site
 * (page views cover those) and for anything that is not a web or mail link.
 */
export function clickEventFor(
  href: string,
  getAttribute: (name: string) => string | null,
  currentHost: string,
): ClickEvent | null {
  let url: URL;
  try {
    url = new URL(href, `https://${currentHost}/`);
  } catch {
    return null;
  }
  if (url.protocol === "mailto:") {
    return { event: "email_clicked", properties: {} };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const target = `${url.origin}${url.pathname}`;
  const mark = getAttribute(LINK_ATTRIBUTE);
  if (mark === "resume") {
    return { event: "resume_clicked", properties: { url: target } };
  }
  if (url.host === currentHost) return null;

  const destination =
    mark && MARKED_DESTINATIONS.has(mark)
      ? (mark as LinkDestination)
      : destinationForHost(url.hostname);
  const projectId = getAttribute(PROJECT_ATTRIBUTE);
  return {
    event: "outbound_link_clicked",
    properties: {
      destination,
      host: url.hostname,
      url: target,
      ...(projectId ? { project_id: projectId } : {}),
    },
  };
}
