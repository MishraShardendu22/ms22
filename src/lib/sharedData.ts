import { unstable_cache } from "next/cache";

/** How long one saved answer serves every visitor. */
export const SHARED_CACHE_SECONDS = 300;

/** Pause after a failed load, so an outage or a rate limit is not hammered. */
export const RETRY_PAUSE_MS = 60_000;

/**
 * Runs one load at a time per server and pauses after a failure. Next.js keeps
 * the last good copy when a refresh throws, but starts a new refresh on every
 * visit until one succeeds.
 */
export function calmLoader<T>(load: () => Promise<T>): () => Promise<T> {
  let running: Promise<T> | null = null;
  let retryAt = 0;
  return () => {
    if (running) return running;
    if (Date.now() < retryAt) {
      return Promise.reject(new Error("Waiting before the next attempt"));
    }
    running = load()
      .catch((error) => {
        retryAt = Date.now() + RETRY_PAUSE_MS;
        throw error;
      })
      .finally(() => {
        running = null;
      });
    return running;
  };
}

/**
 * Data loaded once per SHARED_CACHE_SECONDS and shared by every visitor. A load
 * that fails must throw: it is then not saved and the last good copy stays.
 * Server only.
 */
export function shared<T>(key: string, load: () => Promise<T>) {
  return unstable_cache(calmLoader(load), [`shared-${key}`], {
    revalidate: SHARED_CACHE_SECONDS,
    tags: ["shared-data"],
  });
}
