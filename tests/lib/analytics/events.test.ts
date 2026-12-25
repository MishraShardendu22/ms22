import { describe, expect, it } from "vitest";
import { clickEventFor } from "@/lib/analytics/events";

const HOST = "mishrashardendu22.dev";

function click(href: string, attributes: Record<string, string> = {}) {
  return clickEventFor(href, (name) => attributes[name] ?? null, HOST);
}

describe("clickEventFor", () => {
  it("ignores links within this site and non-web links", () => {
    expect(click("/projects")).toBeNull();
    expect(click(`https://${HOST}/projects`)).toBeNull();
    expect(click("#projects")).toBeNull();
    expect(click("tel:123")).toBeNull();
    expect(click("javascript:void(0)")).toBeNull();
  });

  it("sends email_clicked for mailto links without the address", () => {
    expect(click("mailto:someone@example.com")).toEqual({
      event: "email_clicked",
      properties: {},
    });
  });

  it("sends resume_clicked for the marked resume link", () => {
    expect(
      click("https://drive.google.com/drive/folders/abc?usp=sharing", {
        "data-analytics-link": "resume",
      }),
    ).toEqual({
      event: "resume_clicked",
      properties: { url: "https://drive.google.com/drive/folders/abc" },
    });
  });

  it("names profile sites by host", () => {
    const cases: Array<[string, string]> = [
      ["https://github.com/MishraShardendu22", "github"],
      ["https://www.linkedin.com/in/shardendumishra22", "linkedin"],
      ["https://x.com/Shardendu_M", "x"],
      ["https://www.instagram.com/mishrashardendu22/", "instagram"],
      ["https://www.youtube.com/@Shardendu_Mishra", "youtube"],
      ["https://leetcode.com/u/someone", "leetcode"],
      [`https://docs.${HOST}/`, "own_site"],
      ["https://github.mishrashardendu22.is-a.dev/", "own_site"],
      ["https://shardendu.is-a.dev/", "own_site"],
      ["https://example.com/", "other"],
    ];
    for (const [href, destination] of cases) {
      expect(click(href)?.properties).toMatchObject({ destination });
    }
  });

  it("uses the project markers and drops the query string", () => {
    expect(
      click("https://github.com/MishraShardendu22/repo?tab=readme", {
        "data-analytics-link": "project_code",
        "data-analytics-project": "p1",
      }),
    ).toEqual({
      event: "outbound_link_clicked",
      properties: {
        destination: "project_code",
        host: "github.com",
        url: "https://github.com/MishraShardendu22/repo",
        project_id: "p1",
      },
    });
  });

  it("ignores unknown markers", () => {
    expect(
      click("https://github.com/x", { "data-analytics-link": "bogus" })
        ?.properties,
    ).toMatchObject({ destination: "github" });
  });
});
