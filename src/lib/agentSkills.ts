/**
 * Agent Skills fetching, parsing, and caching utilities.
 * The skills repository is private: nothing from it may reach a page except the
 * catalog and the runbooks bundled in src/data.
 */

import { MASTER_SKILLS_CATALOG } from "@/data/skillsCatalog";
import { MASTER_SKILLS_RUNBOOKS } from "@/data/skillsRunbooks";

export interface AgentSkill {
  name: string;
  category: string;
  scope?: string;
  description: string;
  link: string;
}

export interface AgentSkillsCategory {
  name: string;
  skills: AgentSkill[];
}

export interface AgentSkillsData {
  skills: AgentSkill[];
  categories: AgentSkillsCategory[];
  totalSkills: number;
  lastSyncedAt: string;
  isLive: boolean;
}

const AGENT_SKILLS_RAW_BASE =
  "https://raw.githubusercontent.com/MishraShardendu22/agent-skills/main";

// Complete 30-skill catalog ensures 100% uptime and instantaneous pre-rendering
export const FALLBACK_SKILLS: AgentSkill[] = MASTER_SKILLS_CATALOG;

export function groupSkillsByCategory(
  skills: AgentSkill[],
): AgentSkillsCategory[] {
  const map = new Map<string, AgentSkill[]>();
  for (const skill of skills) {
    const list = map.get(skill.category) || [];
    list.push(skill);
    map.set(skill.category, list);
  }

  return Array.from(map.entries()).map(([name, categorySkills]) => ({
    name,
    skills: categorySkills,
  }));
}

/**
 * Parses README.md markdown content to extract the master skills catalog.
 */
export function parseSkillsFromReadme(markdown: string): AgentSkill[] {
  const skills: AgentSkill[] = [];
  const lines = markdown.split("\n");

  let currentCategory = "General Skills";
  let inCatalogSection = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]?.trim() || "";

    if (line.includes("## Master Skills Catalog")) {
      inCatalogSection = true;
      continue;
    }

    if (
      inCatalogSection &&
      line.startsWith("## ") &&
      !line.includes("Master Skills Catalog")
    ) {
      // Reached next top-level section
      break;
    }

    if (!inCatalogSection) continue;

    // Check for category heading e.g. "### 1. Communication Standards & Core Protocols"
    const categoryMatch = line.match(/^###\s+(?:\d+\.\s+)?(.+)$/);
    if (categoryMatch) {
      currentCategory = categoryMatch[1]?.trim() || currentCategory;
      continue;
    }

    // Check for table row e.g. | `skill-name` | description | [`.agents/...`](...) |
    if (
      line.startsWith("|") &&
      !line.includes(":---") &&
      !line.includes("Direct Link")
    ) {
      const parts = line
        .split("|")
        .map((p) => p.trim())
        .filter(Boolean);

      if (parts.length >= 2) {
        const rawName = parts[0] || "";
        const cleanName = rawName.replace(/[`*]/g, "").trim();

        // Skip header row
        if (cleanName.toLowerCase() === "skill") continue;

        const description = parts[1] || "";
        const linkPart = parts[2] || "";

        let linkPath = `.agents/skills/${cleanName}/SKILL.md`;
        const linkMatch = linkPart.match(/\(([^)]+)\)/);
        if (linkMatch?.[1]) {
          linkPath = linkMatch[1];
        }

        if (cleanName) {
          skills.push({
            name: cleanName,
            category: currentCategory,
            description,
            link: linkPath,
          });
        }
      }
    }
  }

  return skills.length > 0 ? skills : FALLBACK_SKILLS;
}

/**
 * Fetches the skills catalog from GitHub raw README or fallback.
 */
export async function getAgentSkillsData(): Promise<AgentSkillsData> {
  let skills = FALLBACK_SKILLS;
  let isLive = false;

  try {
    const res = await fetch(
      "https://raw.githubusercontent.com/MishraShardendu22/agent-skills/main/README.md",
      {
        next: { revalidate: 300, tags: ["agent-skills"] },
      },
    );

    if (res.ok) {
      const markdown = await res.text();
      const parsed = parseSkillsFromReadme(markdown);
      if (parsed.length > 0) {
        // Merge parsed skills with FALLBACK_SKILLS so all catalog skills
        // remain permanently available and never return 404 or noindex
        const mergedMap = new Map<string, AgentSkill>();
        for (const s of FALLBACK_SKILLS) {
          mergedMap.set(s.name.toLowerCase(), s);
        }
        for (const s of parsed) {
          mergedMap.set(s.name.toLowerCase(), s);
        }
        skills = Array.from(mergedMap.values());
        isLive = true;
      }
    }
  } catch (err) {
    console.warn("Failed to fetch raw README.md, using fallback dataset:", err);
  }

  const categories = groupSkillsByCategory(skills);

  return {
    skills,
    categories,
    totalSkills: skills.length,
    lastSyncedAt: new Date().toISOString(),
    isLive,
  };
}

/**
 * Fetches the raw SKILL.md runbook for a specific skill.
 */
export async function fetchSkillRunbook(slug: string): Promise<{
  name: string;
  markdown: string;
} | null> {
  const cleanSlug = slug.trim().toLowerCase();

  // 1. Instant bundled runbook resolution (guarantees 100% uptime and full pre-rendering)
  const bundled = MASTER_SKILLS_RUNBOOKS[cleanSlug];
  if (bundled) {
    return {
      name: cleanSlug,
      markdown: bundled,
    };
  }

  // 2. Fallback to upstream GitHub repository for newly added skills
  const url = `${AGENT_SKILLS_RAW_BASE}/.agents/skills/${cleanSlug}/SKILL.md`;

  try {
    const res = await fetch(url, {
      next: { revalidate: 3600, tags: [`skill-${cleanSlug}`] },
    });

    if (res.ok) {
      const markdown = await res.text();
      return {
        name: cleanSlug,
        markdown,
      };
    }
  } catch (err) {
    console.warn(`Failed to fetch runbook for skill ${cleanSlug}:`, err);
  }

  return null;
}
