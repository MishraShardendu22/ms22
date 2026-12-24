import { afterEach, describe, expect, it, vi } from "vitest";
import {
  loadGitHubCalendar,
  loadGitHubProfile,
  loadGitHubStars,
} from "@/component/Stats/githubStats";
import { getGymData } from "@/lib/gym";
import { calmLoader, RETRY_PAUSE_MS } from "@/lib/sharedData";
import { loadAll, pageOf, unwrap } from "@/static/api/api.cached";

describe("shared backend lists", () => {
  it("loads every batch in order", async () => {
    const all = Array.from({ length: 250 }, (_, i) => i);
    const loadBatch = vi.fn(async (page: number, limit: number) => ({
      items: all.slice((page - 1) * limit, page * limit),
      total: all.length,
    }));
    expect(await loadAll(loadBatch)).toEqual(all);
    expect(loadBatch).toHaveBeenCalledTimes(3);
  });

  it("asks once for a short or empty list", async () => {
    const loadBatch = vi.fn(async () => ({ items: [], total: 0 }));
    expect(await loadAll(loadBatch)).toEqual([]);
    expect(loadBatch).toHaveBeenCalledTimes(1);
  });

  it("throws on a failed answer, so it is never saved", () => {
    expect(() =>
      unwrap({ status: 500, message: "", data: [] }, "projects"),
    ).toThrow("no projects");
  });

  it("cuts pages like the backend does", () => {
    const items = [1, 2, 3, 4, 5];
    expect(pageOf(items, 1, 4)).toEqual({
      items: [1, 2, 3, 4],
      totalPages: 2,
      hasNext: true,
      hasPrevious: false,
    });
    expect(pageOf(items, 2, 4)).toMatchObject({
      items: [5],
      hasNext: false,
      hasPrevious: true,
    });
    expect(pageOf(items, 999, 4).items).toEqual([]);
    expect(pageOf(items, -3, 4).items).toEqual([1, 2, 3, 4]);
    expect(pageOf(items, Number.NaN, 4).items).toEqual([1, 2, 3, 4]);
    expect(pageOf([], 1, 4).totalPages).toBe(1);
  });
});

describe("gym page when GitHub refuses", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  const refuse = () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("rate limited", { status: 403 })),
    );
  };

  it("throws on the live site, so the last good page stays up", async () => {
    refuse();
    await expect(getGymData()).rejects.toThrow("403");
  });

  it("does not fail a build", async () => {
    refuse();
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    expect(await getGymData()).toBeNull();
  });
});

describe("GitHub numbers on the homepage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("throws on failure, so the last good numbers stay", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 429 })),
    );
    await expect(loadGitHubProfile()).rejects.toThrow("429");
    await expect(loadGitHubStars()).rejects.toThrow("429");
    await expect(loadGitHubCalendar()).rejects.toThrow("429");
  });

  it("asks GitHub itself when the backend answers with an error body", async () => {
    const profile = { login: "MishraShardendu22" };
    const fetchMock = vi.fn(async (url: string) =>
      Response.json(
        url.startsWith("https://api.github.com/")
          ? profile
          : { message: "Bad credentials" },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    expect(await loadGitHubProfile()).toEqual(profile);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("calmLoader", () => {
  afterEach(() => vi.useRealTimers());

  it("runs one load for visits that arrive together", async () => {
    const load = vi.fn(async () => "data");
    const get = calmLoader(load);
    expect(await Promise.all([get(), get(), get()])).toEqual([
      "data",
      "data",
      "data",
    ]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("waits a minute after a failure, then tries again", async () => {
    vi.useFakeTimers();
    const load = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("429"))
      .mockResolvedValue("data");
    const get = calmLoader(load);
    await expect(get()).rejects.toThrow("429");
    await expect(get()).rejects.toThrow("Waiting");
    expect(load).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(RETRY_PAUSE_MS);
    expect(await get()).toBe("data");
  });
});
