import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const SITE_ENV = [
  "NEXT_PUBLIC_BASE_URL",
  "NEXT_PUBLIC_BLOGS_URL",
  "NEXT_PUBLIC_GITHUB_BACKUP_URL",
  "NEXT_PUBLIC_ADMIN_URL",
  "NEXT_PUBLIC_DOCS_URL",
  "NEXT_PUBLIC_DESIGN_URL",
  "NEXT_PUBLIC_OBSERVATORY_CDN_URL",
  "NEXT_PUBLIC_FROZEN_UI_URL",
];

// domains.ts reads process.env at import time, so each case re-imports it.
async function loadDomains(env: Record<string, string> = {}) {
  vi.resetModules();
  for (const name of SITE_ENV) vi.stubEnv(name, env[name] ?? "");
  return import("@/static/domains");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("domain defaults", () => {
  it("serves the portfolio from mishrashardendu22.dev", async () => {
    const { PRIMARY_DOMAIN, BaseURL, DomainName, getFullUrl } =
      await loadDomains();
    expect(PRIMARY_DOMAIN).toBe("mishrashardendu22.dev");
    expect(BaseURL).toBe("https://mishrashardendu22.dev");
    expect(DomainName).toBe("mishrashardendu22.dev");
    expect(getFullUrl("/projects")).toBe(
      "https://mishrashardendu22.dev/projects",
    );
  });

  it("keeps sibling sites on hosts that serve today", async () => {
    const { SUBDOMAINS } = await loadDomains();
    expect(SUBDOMAINS).toEqual({
      blogs: "https://blogs.mishrashardendu22.is-a.dev",
      github: "https://github.mishrashardendu22.is-a.dev",
      admin: "https://admin.mishrashardendu22.is-a.dev",
      docs: "https://holdfast-docs.mishrashardendu22.dev",
      design: "https://holdfast-design.mishrashardendu22.dev",
      observatoryCdn: "https://observatory-cdn.mishrashardendu22.is-a.dev",
      frozenUi: "https://shardendu.is-a.dev",
    });
  });

  it("lets env vars override every address", async () => {
    const { BaseURL, SUBDOMAINS } = await loadDomains({
      NEXT_PUBLIC_BASE_URL: "https://example.test/",
      NEXT_PUBLIC_BLOGS_URL: "https://blog.example.test",
      NEXT_PUBLIC_DOCS_URL: "https://docs.example.test",
    });
    expect(BaseURL).toBe("https://example.test");
    expect(SUBDOMAINS.blogs).toBe("https://blog.example.test");
    expect(SUBDOMAINS.docs).toBe("https://docs.example.test");
  });
});

describe("static SEO files", () => {
  const publicDir = path.join(process.cwd(), "public");
  const read = (name: string) =>
    fs.readFileSync(path.join(publicDir, name), "utf8");
  // The old root host, not its sibling subdomains such as blogs.<old host>.
  const oldRoot = /(?<![.\w-])mishrashardendu22\.is-a\.dev/;

  it.each(["sitemap.xml", "robots.txt", "llms.txt", "humans.txt"])(
    "%s does not name the old portfolio address",
    (name) => {
      expect(read(name)).not.toMatch(oldRoot);
    },
  );

  it("lists only new-domain URLs in sitemap.xml", () => {
    const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (match) => match[1],
    );
    expect(locs.length).toBeGreaterThan(0);
    for (const loc of locs) {
      expect(loc.startsWith("https://mishrashardendu22.dev/")).toBe(true);
    }
  });

  it("points robots.txt at the new sitemap", () => {
    expect(read("robots.txt")).toContain(
      "Sitemap: https://mishrashardendu22.dev/sitemap.xml",
    );
  });
});
