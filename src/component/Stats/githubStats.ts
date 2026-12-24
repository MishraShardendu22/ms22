import { API_BASE_URL } from "@/constants/url";
import { shared } from "@/lib/sharedData";
import type { GitHubCalendarResponse } from "@/static/githubData";
import type { GitHubData } from "@/types/stats";

/** GitHub numbers shared by every visitor. A failed load throws. */
async function fetchJson(url: string, headers: Record<string, string> = {}) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (Portfolio)",
      ...headers,
    },
  });
  if (!res.ok) throw new Error(`${url} returned ${res.status}`);
  return res.json();
}

async function fetchProfile(
  url: string,
  headers?: Record<string, string>,
): Promise<GitHubData> {
  const data = await fetchJson(url, headers);
  // The backend answers 200 with GitHub's error message in the body.
  if (!data?.login || data.message) throw new Error(`${url} has no profile`);
  return data;
}

export function loadGitHubProfile(): Promise<GitHubData> {
  return fetchProfile(`${API_BASE_URL}/api/github`).catch(() => {
    const token = process.env.GITHUB_TOKEN;
    return fetchProfile(
      "https://api.github.com/users/MishraShardendu22",
      token ? { Authorization: `Bearer ${token}` } : {},
    );
  });
}

export async function loadGitHubStars(): Promise<number> {
  const data = await fetchJson(`${API_BASE_URL}/api/github/stars`);
  if (typeof data?.stars !== "number" || data.stars <= 0) {
    throw new Error("The backend returned no stars");
  }
  return data.stars;
}

export async function loadGitHubCalendar(): Promise<GitHubCalendarResponse> {
  const data = await fetchJson(`${API_BASE_URL}/api/github/calendar`);
  if (!Array.isArray(data?.contributions) || data.contributions.length === 0) {
    throw new Error("The backend returned no contributions");
  }
  return data;
}

export const getSharedGitHubProfile = shared(
  "github-profile",
  loadGitHubProfile,
);
export const getSharedGitHubStars = shared("github-stars", loadGitHubStars);
export const getSharedGitHubCalendar = shared(
  "github-calendar",
  loadGitHubCalendar,
);
