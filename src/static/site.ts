import { CDN_PROFESSIONAL_AVIF } from "./cdn";
import { SUBDOMAINS } from "./data";
import { IDENTITY_PROFILE_URLS } from "./profiles";

export const SITE_NAME = "Shardendu Sankritya Mishra";
export const SITE_DESCRIPTION =
  "Professional personal website showcasing projects, experiences, skills, and certifications";

export const SEO_KEYWORDS = [
  "Shardendu Sankritya Mishra",
  "Software Engineer",
  "Software Developer",
  "Go Developer",
  "React Developer",
  "Next.js Developer",
  "TypeScript Developer",
  "Portfolio",
  "Web Development",
  "IIIT Dharwad",
  "Full Stack Developer",
  "Cloud Native Development",
  "Docker",
  "Kubernetes",
];

export const SAME_AS_URLS = [
  ...IDENTITY_PROFILE_URLS,
  SUBDOMAINS.holdfast,
  SUBDOMAINS.blogs,
  SUBDOMAINS.github,
  SUBDOMAINS.docs,
  SUBDOMAINS.design,
  SUBDOMAINS.observatoryCdn,
  SUBDOMAINS.frozenUi,
];

const KNOWS_ABOUT = [
  "Software Development",
  "Go Programming",
  "React",
  "Next.js",
  "TypeScript",
  "Web Development",
  "Cloud Computing",
];

export function getRootJsonLd(baseUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: SITE_NAME,
    url: baseUrl,
    image: CDN_PROFESSIONAL_AVIF,
    jobTitle: "Software Developer and Engineer",
    worksFor: {
      "@type": "Organization",
      name: "IIIT Dharwad",
    },
    alumniOf: {
      "@type": "EducationalOrganization",
      name: "Indian Institute of Information Technology Dharwad",
    },
    sameAs: SAME_AS_URLS,
    knowsAbout: KNOWS_ABOUT,
  };
}
