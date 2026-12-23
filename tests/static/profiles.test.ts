import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SOCIAL_LINKS } from "@/constants/links";
import { FOOTER_COLUMNS } from "@/static/info/footer";
import { IDENTITY_PROFILE_URLS, PROFILES } from "@/static/profiles";
import { SAME_AS_URLS } from "@/static/site";

const allUrls = [
  ...Object.values(PROFILES),
  ...SOCIAL_LINKS.map((link) => link.url),
  ...FOOTER_COLUMNS.flatMap((column) => column.links.map((link) => link.url)),
  ...SAME_AS_URLS,
];

describe("public profile links", () => {
  it("never point at twitter.com", () => {
    for (const url of allUrls) expect(url).not.toMatch(/twitter\.com/);
  });

  it("use https or a site-relative path", () => {
    for (const url of allUrls) expect(url).toMatch(/^(https:\/\/|\/)/);
  });

  it("list the public Instagram as the main one", () => {
    expect(PROFILES.instagram).toContain("shardendumishra22");
    expect(IDENTITY_PROFILE_URLS).toContain(PROFILES.instagram);
    // The personal account is linked, but it is not an identity profile.
    expect(IDENTITY_PROFILE_URLS).not.toContain(PROFILES.instagramPersonal);
  });

  it("put Holdfast in both the footer and /links", () => {
    const footer = FOOTER_COLUMNS.flatMap((column) => column.links);
    expect(footer.some((link) => link.label === "Holdfast")).toBe(true);
    expect(SOCIAL_LINKS.some((link) => link.platform === "holdfast")).toBe(
      true,
    );
  });

  it("keep the LinkedIn QR code in step with the profile URL", () => {
    // scripts/linkedin-qr.mjs records the encoded URL in the image's <title>.
    const svg = readFileSync("public/images/linkedin-qr.svg", "utf8");
    expect(svg).toContain(`<title>${PROFILES.linkedin}</title>`);
  });

  it("have no duplicate /links entries", () => {
    const urls = SOCIAL_LINKS.map((link) => link.url);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
