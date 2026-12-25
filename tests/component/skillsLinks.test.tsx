import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SkillDetailView, SkillsPageClient } from "@/component/Skills";
import { MASTER_SKILLS_RUNBOOKS } from "@/data/skillsRunbooks";
import { FALLBACK_SKILLS, groupSkillsByCategory } from "@/lib/agentSkills";

const PRIVATE_REPO = /MishraShardendu22\/agent-skills/;

function render(page: ReactElement) {
  const html = renderToStaticMarkup(page);
  return {
    hrefs: Array.from(html.matchAll(/<a [^>]*?href="([^"]*)"/g), (m) => m[1]),
    text: html.replace(/<[^>]+>/g, ""),
  };
}

describe("skills pages", () => {
  it("lists every skill without a link or command for the private repository", () => {
    const { hrefs, text } = render(
      <SkillsPageClient
        initialData={{
          skills: FALLBACK_SKILLS,
          categories: groupSkillsByCategory(FALLBACK_SKILLS),
          totalSkills: FALLBACK_SKILLS.length,
          lastSyncedAt: "2026-12-25T00:00:00.000Z",
          isLive: false,
        }}
      />,
    );

    expect(new Set(hrefs)).toEqual(
      new Set(FALLBACK_SKILLS.map((skill) => `/skills/${skill.name}`)),
    );
    expect(text).not.toMatch(/skills-sync/);
  });

  it.each(FALLBACK_SKILLS)("$name links only to pages that open", (skill) => {
    const { hrefs } = render(
      <SkillDetailView
        skill={skill}
        markdown={MASTER_SKILLS_RUNBOOKS[skill.name] ?? ""}
      />,
    );

    for (const href of hrefs) {
      expect(href).toMatch(/^(https?:\/\/|\/)/);
      expect(href).not.toMatch(PRIVATE_REPO);
    }
  });

  it("keeps the name of a neighbouring runbook file as plain text", () => {
    const { hrefs, text } = render(
      <SkillDetailView
        skill={FALLBACK_SKILLS[0]}
        markdown="See [`the naming rules`](service-naming-standard.md) and [the site](https://example.com)."
      />,
    );

    expect(text).toContain("See the naming rules and the site.");
    expect(hrefs).toEqual(["/skills", "https://example.com"]);
  });
});
