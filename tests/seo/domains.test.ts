import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const SITE_ENV = [
  "NEXT_PUBLIC_BASE_URL",
  "NEXT_PUBLIC_BLOGS_URL",
  "NEXT_PUBLIC_HOLDFAST_URL",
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

  it("points the generated robots.txt at the new sitemap", async () => {
    await loadDomains();
    const { default: robots } = await import("@/app/robots");
    const result = robots();
    expect(result.host).toBe("https://mishrashardendu22.dev");
    expect(result.sitemap).toBe("https://mishrashardendu22.dev/sitemap.xml");
  });

  it("points sibling sites at their live hosts", async () => {
    const { SUBDOMAINS } = await loadDomains();
    expect(SUBDOMAINS).toEqual({
      blogs: "https://blog.mishrashardendu22.dev",
      holdfast: "https://holdfast.mishrashardendu22.dev",
      github: "https://github.mishrashardendu22.is-a.dev",
      admin: "https://admin.mishrashardendu22.dev",
      docs: "https://holdfast-docs.mishrashardendu22.dev",
      design: "https://holdfast-design.mishrashardendu22.dev",
      observatoryCdn: "https://observatory-cdn.mishrashardendu22.dev",
      frozenUi: "https://shardendu.is-a.dev",
    });
  });

  it("lets env vars override every address", async () => {
    const { BaseURL, SUBDOMAINS } = await loadDomains({
      NEXT_PUBLIC_BASE_URL: "https://example.test/",
      NEXT_PUBLIC_BLOGS_URL: "https://blog.example.test",
      NEXT_PUBLIC_HOLDFAST_URL: "https://holdfast.example.test",
      NEXT_PUBLIC_GITHUB_BACKUP_URL: "https://github.example.test",
      NEXT_PUBLIC_ADMIN_URL: "https://admin.example.test",
      NEXT_PUBLIC_DOCS_URL: "https://docs.example.test",
      NEXT_PUBLIC_DESIGN_URL: "https://design.example.test",
      NEXT_PUBLIC_OBSERVATORY_CDN_URL: "https://cdn.example.test",
      NEXT_PUBLIC_FROZEN_UI_URL: "https://frozen.example.test",
    });
    expect(BaseURL).toBe("https://example.test");
    expect(SUBDOMAINS).toEqual({
      blogs: "https://blog.example.test",
      holdfast: "https://holdfast.example.test",
      github: "https://github.example.test",
      admin: "https://admin.example.test",
      docs: "https://docs.example.test",
      design: "https://design.example.test",
      observatoryCdn: "https://cdn.example.test",
      frozenUi: "https://frozen.example.test",
    });
  });
});

describe("static SEO files", () => {
  const publicDir = path.join(process.cwd(), "public");
  const read = (name: string) =>
    fs.readFileSync(path.join(publicDir, name), "utf8");
  // The old root host, not its sibling subdomains such as blogs.<old host>.
  const oldRoot = /(?<![.\w-])mishrashardendu22\.is-a\.dev/;

  it.each(["llms.txt", "humans.txt"])(
    "%s does not name the old portfolio address",
    (name) => {
      expect(read(name)).not.toMatch(oldRoot);
    },
  );

  // src/app/sitemap.ts and src/app/robots.ts build these from BaseURL. A copy
  // in public/ would be a second, unserved source that drifts from them.
  it.each(["sitemap.xml", "robots.txt"])(
    "%s comes only from the app route, not public/",
    (name) => {
      expect(fs.existsSync(path.join(publicDir, name))).toBe(false);
    },
  );
});
